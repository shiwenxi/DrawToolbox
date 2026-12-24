#if !__has_include(<Cocoa/Cocoa.h>)
@interface NSBitmapImageRep:NSObject
- (instancetype)initWithData:(NSData*)data;
@property(readonly) NSInteger pixelsWide,pixelsHigh;
@property(readonly) void*CGImage;
- (NSColor*)colorAtX:(NSInteger)x y:(NSInteger)y;
@end
typedef void* CGColorSpaceRef;
extern void* CGColorSpaceCreateDeviceRGB(void);
extern void CGColorSpaceRelease(void*);
extern CGContextRef CGBitmapContextCreate(void*,size_t,size_t,size_t,size_t,void*,unsigned);
extern void CGContextDrawImage(CGContextRef,NSRect,void*);
extern void CGContextRelease(CGContextRef);
#endif
typedef struct {unsigned char r,g,b,y;} PhotoPixel;
typedef struct {PhotoPixel*p;int w,h,pad;} Photo;
typedef struct {int l,r,t,b;} InkBox;
static int inkAt(Photo f,int x,int y){return f.p[y*f.w+x].y;}
static BOOL offPaper(PhotoPixel a,PhotoPixel b){
 return abs(a.r-b.r)>22||abs(a.g-b.g)>22||abs(a.b-b.b)>22;
}
// Decode a sampled 95-module line when Vision misses a small code on a large package.
static NSString*lineEAN(char*s){
 static const int L[]={13,25,19,61,35,49,47,59,55,11},P[]={0,11,13,14,19,25,28,21,22,26};
 if(!s[0]||s[1]||!s[2]||!s[92]||s[93]||!s[94])return nil;
 for(int i=0;i<5;i++)if(s[45+i]!=i%2)return nil;
 char d[14]={0};int parity=0;
 for(int i=1;i<=12;i++){
   int v=0,g=0;
   for(int j=0;j<7;j++){int b=s[3+7*(i-1)+(i>6?5:0)+j];v=v*2+(b^(i>6));g|=(1-b)<<j;}
   for(int j=0;j<10;j++){
     if(L[j]==v){d[i]='0'+j;break;}
     if(i<=6&&L[j]==g){d[i]='0'+j;parity|=1<<(6-i);break;}
   }
   if(!d[i])return nil;
 }
 for(int i=0;i<10;i++)if(P[i]==parity)d[0]='0'+i;
 if(!d[0])return nil;
 NSString*code=[NSString stringWithUTF8String:d];
 return same(eanCode(code),code)?code:nil;
}
static int matches(Photo f,int y,int l,double u,const char*bits,int threshold){
 int n=0;for(int i=0;i<95;i++)n+=bits[i]==(inkAt(f,l+(int)((i+.5)*u),y)<threshold);
 return n;
}
// Find the first sustained change of background across a strip. Numerals and
// stray print occupy only a fraction of the strip, unlike the packaging.
static int paperEdge(Photo f,PhotoPixel paper,int start,int end,int a,int b,BOOL vertical){
 int step=end>start?1:-1,run=0,seen=0;
 for(int j=start;j!=end;j+=step){
   int count=0;
   for(int i=a;i<b;i++)count+=offPaper(f.p[vertical?j*f.w+i:i*f.w+j],paper);
   if(count*100>=(b-a)*68){if(++run==2&&seen)return j-step+(step<0);}
   else {seen=1;run=0;}
 }
 return end+(step<0);
}
static InkBox textInk(Photo f,int l,int r,int t,int b,int threshold,double*spacing){
 InkBox box={r,l,b,t};
 // Isolate the first sustained row of numeral ink from packaging, guards and dust.
 if(l>=r||t>=b)return box;
 int start=-1,end=-1,minimum=MAX(2,(r-l)/32);
 for(int y=t;y<b;y++){
   int ink=0;for(int x=l;x<r;x++)ink+=inkAt(f,x,y)<threshold;
   if(ink>=minimum){if(start<0)start=y;end=y+1;}
   else if(start>=0&&y-end>=1){if(end-start>=4)break;start=end=-1;}
 }
 if(start<0||end-start<3)return box;
 t=start;b=end;box.t=b;box.b=t;
 int count=0,starts[6]={0},ends[6]={0};
 for(int x=l;x<r;x++){
   int a=b,z=t;
   for(int y=t;y<b;y++)if(inkAt(f,x,y)<threshold){if(a>y)a=y;z=y+1;}
   if(z-a<2)continue;
   if(!count||x>box.r){if(count<6)starts[count]=x;count++;}if(count<=6)ends[count-1]=x+1;

   if(x<box.l)box.l=x;box.r=x+1;
   if(a<box.t)box.t=a;if(z>box.b)box.b=z;
 }
 *spacing=0;
 if(count==6)for(int j=0;j<6;j++)*spacing+=(j-2.5)*(starts[j]+ends[j])*.5/17.5;
 return box;
}
static NSString*measurePhoto(Photo f,double dx,double dy,NSString*code){
 int w=f.w,h=f.h,p=f.pad,l=0,r=0,row=0,best=0,threshold=128;
 char bits[96]={0};if(code)eanPattern(code,bits);
 // Slide a window over black runs. Never require the whole screenshot to be white.
 for(int j=0;j<64;j++){
   int y=p+(int)((h-2*p)*(j+.5)/64);
   for(int k=0;k<3;k++){
     int cut=(int[]){128,178,83}[k],starts[36],n=0;
     for(int x=p;x<w-p;){
       if(inkAt(f,x,y)>=cut){x++;continue;}
       starts[n%36]=x;n++;while(x<w-p&&inkAt(f,x,y)<cut)x++;
       for(int runs=28;runs<=33&&runs<=n;runs++){
         int a=starts[(n-runs)%36];double u=(x-a)/95.;if(u<1.65)continue;
         if(runs==30){
           char sampled[95];for(int i=0;i<95;i++)sampled[i]=inkAt(f,a+(int)((i+.5)*u),y)<cut;
           NSString*decoded=lineEAN(sampled);
           if(decoded&&code&&!same(decoded,code))return @"DBSCAN:MULTI";
           if(decoded&&!code){code=decoded;eanPattern(code,bits);}
         }
         if(!code)continue;
         int score=matches(f,y,a,u,bits,cut);
         if(score<88)continue;
         int strength=score*100+(k==0?10:0)-abs(runs-30);
         if(strength>best){best=strength;l=a;r=x;row=y;threshold=cut;}
       }
     }
   }
 }
 NSString*partial=code?F(@"DBONLY:%@",code):@"DBSCAN:EMPTY";
 if(!best)return partial;
 double u=(r-l)/95.;
 int t=row,s=row+1;
 while(t>p&&matches(f,t-1,l,u,bits,threshold)>=80)t--;
 while(s<h-p&&matches(f,s,l,u,bits,threshold)>=80)s++;
 if(s-t<8)return partial;
 int g=s;
 while(g<h-p){
   int dark=0;
   for(int i=0;i<6;i++)dark+=inkAt(f,l+(int)(((int[]){0,2,46,48,92,94}[i]+.5)*u),g)<threshold;
   if(dark<4)break;g++;
 }
 int mid=(t+s)/2;
 // A single narrow gap can be gray after antialiasing. Sample many spaces
 // and take the upper quartile so the bar fringes do not become "paper".
 PhotoPixel candidates[95];int nc=0;
 for(int i=0;i<95;i++)if(!bits[i]){
   PhotoPixel v=f.p[mid*w+l+(int)((i+.5)*u)];
   int j=nc++;while(j&&candidates[j-1].y>v.y){candidates[j]=candidates[j-1];j--;}
   candidates[j]=v;
 }
 PhotoPixel paper=candidates[nc*3/4];
 int a=t+(s-t)/4,b=s-(s-t)/4;
 int left=paperEdge(f,paper,l-1,p-1,a,b,NO),right=paperEdge(f,paper,r,w-p,a,b,NO);
 int top=paperEdge(f,paper,t-1,p-1,l,r,YES),bottom=paperEdge(f,paper,g,h-p,l,r,YES);
 NSString*base=F(@"DBEXT:%@:%.3f:%.3f:%.3f:%.3f:%.3f:%.3f:NONE:%.6f:IMAGE",code,(g-t)*dy,(s-t)*dy,(l-left)*dx,(right-r)*dx,(t-top)*dy,(bottom-g)*dy,u*dx);
 double pitch[3]={0};InkBox boxes[3];
 for(int i=1;i<3;i++){
   int off=i==1?3:50;
   boxes[i]=textInk(f,l+(int)round((off+.15)*u),l+(int)round((off+41.85)*u),s,bottom,threshold,&pitch[i]);
   int bw=boxes[i].r-boxes[i].l,bh=boxes[i].b-boxes[i].t;
   if(bw<18*u||bh<4||bh*dy<.1)return base;
 }
 int low=fmin(boxes[1].t,boxes[2].t),high=fmax(boxes[1].b,boxes[2].b);
 int firstRight=l-(int)round(.2*u);
 boxes[0]=textInk(f,MAX(left,l-(int)ceil(16*u)),firstRight,MAX(s,low-2),MIN(bottom,high+2),threshold,&pitch[0]);
 double height=(boxes[1].b-boxes[1].t+boxes[2].b-boxes[2].t)*.5;
 double gap=(boxes[1].t+boxes[2].t)*.5-s;
 if(high-low>height*1.5)return base;
 double spacing=pitch[1]&&pitch[2]?(pitch[1]+pitch[2])*.5:fmax(pitch[1],pitch[2]);
 if(spacing<2*u||spacing>8*u)spacing=0;
 BOOL first=boxes[0].b-boxes[0].t>=.5*height&&boxes[0].b-boxes[0].t<=1.5*height&&boxes[0].r-boxes[0].l<10*u;
 double lead=first?(l-(boxes[0].l+boxes[0].r)*.5)*dx:0;
 NSString*result=F(@"%@:%.3f:%.3f:%.3f:%.3f",base,height*dy,spacing*dx,gap*dy,lead);
 if(!first)return result;
 char token[92]="B";
 for(int i=0;i<3;i++){
   InkBox v=boxes[i];
   double run[]={((v.l+v.r)*.5-l)*dx,(v.r-v.l)*dx,(v.b-v.t)*dy,(v.t-s)*dy,0};
   for(int j=0;j<5;j++)snprintf(token+1+30*i+6*j,7,"%06X",8388608+(int)round(run[j]*1000));
 }
 return F(@"%@:%s",result,token);
}
// eanImage pads an 800 point image with 60 points on all four edges.
static NSString*photoSettings(NSData*data,double width,double height){
 NSString*code=scanImage(data);
 if(same(code,@"MULTI"))return @"DBSCAN:MULTI";
 if(!same(eanCode(code),code))code=nil;
 NSString*partial=code?F(@"DBONLY:%@",code):@"DBSCAN:EMPTY";
 NSBitmapImageRep*r=[[NSBitmapImageRep alloc]initWithData:data];
 int w=(int)r.pixelsWide,h=(int)r.pixelsHigh,p=(int)round(60*fmax(w,h)/920.);
 if(w>4096||h>4096||w-2*p<156||h-2*p<35||!(width>0&&height>0)||!r.CGImage)return partial;
 PhotoPixel*buf=calloc(w*h,sizeof(PhotoPixel));if(!buf)return partial;
 CGColorSpaceRef space=CGColorSpaceCreateDeviceRGB();
 CGContextRef ctx=CGBitmapContextCreate(buf,w,h,8,w*4,space,16385);
 CGColorSpaceRelease(space);
 if(!ctx){free(buf);return partial;}
 CGContextDrawImage(ctx,RECT(0,0,w,h),r.CGImage);CGContextRelease(ctx);
 for(int i=0;i<w*h;i++)buf[i].y=(77*buf[i].r+150*buf[i].g+29*buf[i].b)>>8;
 NSString*result=measurePhoto((Photo){buf,w,h,p},width/(w-2*p),height/(h-2*p),code);
 free(buf);return result;
}
