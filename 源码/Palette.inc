// Keep CDR values, screen labels and serialized requests identical.
#import "Library.inc"
static Ink4 localInk(NSString *hex){
 long n=strtol(hex.UTF8String,NULL,16);
 int r=(n>>16)&255,g=(n>>8)&255,b=n&255,h=(int)fmax(r,fmax(g,b));
 int Cc=h?(int)round((h-r)*100.0/h):0,M=h?(int)round((h-g)*100.0/h):0,Y=h?(int)round((h-b)*100.0/h):0,K=(int)round((255-h)*100.0/255);
 return (Ink4){Cc,M,Y,K};
}
static NSString *cmykCode(NSString *hex,int style){return bookCode(localInk(hex),style);}
static NSArray *descriptions(void){return @[@"邻近色",@"互补色",@"三角色",@"同色系"];}
static NSArray *fallback(NSString*seed,int m){
  NSColor*c=C(seed);double r=c.redComponent,g=c.greenComponent,b=c.blueComponent;
  double hi=fmax(r,fmax(g,b)),lo=fmin(r,fmin(g,b)),d=hi-lo,l=(hi+lo)/2;
  double h=d==0?210:60*(hi==r?(g-b)/d:hi==g?(b-r)/d+2:(r-g)/d+4),s=d==0?0:d/(1-fabs(2*l-1));
  const int angles[][4]={{16,-22,38,-42},{180,178,12,196},{120,240,130,230},{0,0,0,0}};
  const double ls[]={.78,.32,.56,.9},ss[]={.87,.96,.98,.64};
  NSMutableArray *p=[NSMutableArray array];[p addObject:seed];
  for(int i=0;i<4;i++){
    int v[3];double light=ls[i],sat=m==3?s:cap(fmax(.27,s)*ss[i],0,.94);
    for(int j=0;j<3;j++){
      double k=fmod((12-4*j)+(h+angles[m][i]+720)/30,12);
      v[j]=(int)round(255*(light-sat*fmin(light,1-light)*cap(fmin(k-3,9-k),-1,1)));
    }
    [p addObject:F(@"%02X%02X%02X",v[0],v[1],v[2])];
  }return p;
}

#import "Proof.inc"
