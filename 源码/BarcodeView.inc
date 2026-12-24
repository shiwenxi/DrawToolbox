@interface LiveNumber:PanelEntry @end
@implementation LiveNumber
- (void)textDidChange:(NSNotification*)note{
 [super textDidChange:note];[self sendAction:self.action to:self.target];
}
@end
static NSString*eanCode(NSString*input){
 if(input.length!=12&&input.length!=13)return nil;
 int sum=0;
 for(int i=0;i<input.length;i++){
   int d=[input characterAtIndex:i]-48;if(d<0||d>9)return nil;
   if(i<12)sum+=d*(i%2?3:1);
 }
 return F(@"%.12s%d",input.UTF8String,(10-sum%10)%10);
}
static void eanPattern(NSString*value,char bits[96]){
 static const unsigned left[]={13,25,19,61,35,49,47,59,55,11};
 static const int parity[]={0,11,13,14,19,25,28,21,22,26};
 const char*d=value.UTF8String;
 int n=0;bits[n++]=1;bits[n++]=0;bits[n++]=1;
 for(int i=1;i<=12;i++){
   if(i==7)for(int j=0;j<5;j++)bits[n++]=j%2;
   BOOL flip=i<=6&&(parity[d[0]-48]&(1<<(6-i)));
   for(int j=0;j<7;j++)bits[n++]=((left[d[i]-48]>>(flip?j:6-j))&1)^(i>6||flip);
 }
 bits[n++]=1;bits[n++]=0;bits[n++]=1;bits[n]=0;
}
static NSString*fontHex(NSString*name){
 if(!name.length||name.length>128)return nil;
 char out[513];for(int j=0;j<name.length;j++)snprintf(out+4*j,5,"%04X",[name characterAtIndex:j]);
 return [NSString stringWithUTF8String:out];
}
static NSString*fontDecode(NSString*s){
 if(!s.length||s.length%4||s.length>512)return nil;
 unichar buf[128];const char*hex="0123456789ABCDEF";
 for(int j=0;j<s.length;j++){
   int c=[s characterAtIndex:j];if(!c||c>127||!strchr(hex,c))return nil;
   buf[j/4]=(j%4?buf[j/4]*16:0)+(strchr(hex,c)-hex);
 }
 return [NSString stringWithCharacters:buf length:s.length/4];
}
@interface BarcodeView:Surface{
 @public double mm[6],unit,digit[4];BOOL centered;
}
@property(copy) NSString *digits,*family,*layout;
@end
@implementation BarcodeView
- (void)drawRect:(NSRect)dirty{
 if(!_digits){
   NSString*msg=@"输入商品码后预览";
   NSDictionary*a=@{@"NSFont":[NSFont systemFontOfSize:14 weight:.25],@"NSColor":uiColor(soft)};
   [msg drawAtPoint:NSMakePoint((NSWidth(self.bounds)-[msg sizeWithAttributes:a].width)/2,NSHeight(self.bounds)/2-10) withAttributes:a];return;
 }
 double w=95*unit+mm[2]+mm[3],h=mm[0]+mm[4]+mm[5];
 double scale=fmin((NSWidth(self.bounds)-12)/w,(NSHeight(self.bounds)-12)/h),x=(NSWidth(self.bounds)-w*scale)/2,y=(NSHeight(self.bounds)-h*scale)/2;
 [C(@"FFFFFF") setFill];[[NSBezierPath bezierPathWithRoundedRect:RECT(x,y,w*scale,h*scale) xRadius:0 yRadius:0]fill];
 double lead=digit[3]>0?digit[3]:(centered?5.5*unit:mm[2]/2);
 if(centered){
   double left=lead+.33*digit[0],depth=fmax(mm[0],mm[1]+digit[2]+digit[0]);
   x+=(w-95*unit+left)*scale/2;y+=(h-depth)*scale/2;
 }else{x+=mm[2]*scale;y+=mm[4]*scale;}
 char bits[96];eanPattern(_digits,bits);
 [C(@"000000") setFill];
 for(int i=0;i<95;){
   if(!bits[i]){i++;continue;}
   int start=i;while(i<95&&bits[i])i++;
   BOOL guard=start<3||(start>=45&&start<50)||start>=92;
   [[NSBezierPath bezierPathWithRoundedRect:RECT(x+start*unit*scale,y,(i-start)*unit*scale,mm[guard?0:1]*scale) xRadius:0 yRadius:0]fill];
 }
 double measured[15]={0};
 if(_layout.length==91)for(int i=0;i<15;i++){
   char hex[7]={0};memcpy(hex,_layout.UTF8String+1+6*i,6);
   measured[i]=(strtol(hex,NULL,16)-8388608)/1000.;
 }
 NSFont*f=[NSFont fontWithName:_family size:100]?:[NSFont monospacedSystemFontOfSize:100 weight:0];
 CTFontRef face=(__bridge CTFontRef)f;
 for(int i=0;i<13;i++){
   UniChar ch=[_digits characterAtIndex:i];CGGlyph glyph;
   if(!CTFontGetGlyphsForCharacters(face,&ch,&glyph,1))continue;
   CGPathRef outline=CTFontCreatePathForGlyph(face,glyph,NULL);if(!outline)continue;
   CGRect ink=CGPathGetPathBoundingBox(outline);
   if(ink.size.height<=0){CGPathRelease(outline);continue;}
   double pitch=digit[1]>0?digit[1]:7*unit;
   double offset=i==0?-lead:unit*(i<=6?24:71)+((i-1)%6-2.5)*pitch;
   double gap=digit[2],height=digit[0];
   if(_layout.length==91){
     double*r=measured+(i==0?0:i<=6?5:10);
     height=r[2];gap=r[3];offset=r[0];
     if(i)offset+=((i-1)%6-2.5)*(digit[1]>0?digit[1]:(r[1]-fmin(5.75*unit,height*.66))/5);
   }
   CGContextRef ctx=[[NSGraphicsContext currentContext] CGContext];
   CGContextSaveGState(ctx);
   CGContextTranslateCTM(ctx,x+offset*scale,y+(mm[1]+gap+height/2)*scale);
   double k=height*scale/ink.size.height;
   CGContextScaleCTM(ctx,k,-k);CGContextTranslateCTM(ctx,-CGRectGetMidX(ink),-CGRectGetMidY(ink));
   CGContextSetGrayFillColor(ctx,0,1);CGContextAddPath(ctx,outline);CGContextFillPath(ctx);CGPathRelease(outline);
   CGContextRestoreGState(ctx);
 }
}
@end
