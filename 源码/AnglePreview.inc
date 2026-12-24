static void dimText(NSString*s,CGFloat x,CGFloat y,CGFloat size,NSString*key){
 NSDictionary*a=@{NSFontAttributeName:[NSFont monospacedDigitSystemFontOfSize:size weight:.45],NSForegroundColorAttributeName:uiColor(key)};
 NSSize m=[s sizeWithAttributes:a];[s drawAtPoint:NSMakePoint(round(x-m.width/2),round(y-m.height/2)) withAttributes:a];
}
static void dimLine(CGFloat x,CGFloat y,CGFloat a,CGFloat b){
 [NSBezierPath strokeLineFromPoint:NSMakePoint(x,y) toPoint:NSMakePoint(a,b)];
}
static void pathDemo(NSInteger kind){
 [uiColor(white)setStroke];
 CGFloat x=kind==0?13:kind==1?107:122,y=kind==1?28:13,w=kind==0?52:62;
 NSBezierPath*shape=[NSBezierPath bezierPath];shape.lineWidth=1.5;
 [shape moveToPoint:NSMakePoint(x,y+w)];[shape lineToPoint:NSMakePoint(x,y+11)];
 [shape curveToPoint:NSMakePoint(x+11,y) controlPoint1:NSMakePoint(x,y+5) controlPoint2:NSMakePoint(x+5,y)];
 [shape lineToPoint:NSMakePoint(x+w,y)];[shape lineToPoint:NSMakePoint(x+w,y+w)];[shape closePath];[shape stroke];
 [uiColor(mint)setStroke];
 if(kind==0){
  dimText(@"→",82,40,16,soft);
  CGFloat p[]={100,146,154,200,251,302};
  dimLine(100,44,302,44);
  for(int i=0;i<6;i++)dimLine(p[i],39,p[i],49);
  for(int i=0;i<5;i++)if(i!=1)dimText(i<3?@"90":@"100",(p[i]+p[i+1])/2,29,11,white);
  dimLine(150,45,150,56);dimText(@"15.708",150,64,11,mint);
  dimText(@"R10",39,80,11,soft);dimText(@"总长 395.708 mm",201,83,12,mint);
 }else if(kind==1){
  dimLine(118,13,169,13);dimLine(118,10,118,25);dimLine(169,10,169,25);
  dimText(@"90",144,7,10,mint);
  dimLine(93,39,93,90);dimLine(90,39,104,39);dimLine(90,90,104,90);
  dimText(@"90",79,65,11,mint);
  dimLine(110,31,89,14);dimLine(89,14,41,14);dimText(@"15.708",64,7,10,mint);
  dimText(@"弧长 15.708 mm",240,39,12,mint);dimText(@"相邻直线各 90 mm",240,62,11,soft);
 }else dimText(@"总长 395.708 mm",153,87,12,mint);
}
@interface AnglePreview:Surface
@property(copy)NSArray*sectors;
@property(copy)NSString*token;
@property NSInteger selected,hover,low,high;
@property(strong)NSTrackingArea*area;
@property(copy)void(^choose)(void);
@end
@implementation AnglePreview
-(void)reset{
 self.sectors=nil;self.token=nil;_selected=_hover=-1;self.needsDisplay=YES;
}
-(void)updateTrackingAreas{
 [super updateTrackingAreas];if(_area)[self removeTrackingArea:_area];
 _area=[[NSTrackingArea alloc]initWithRect:RECT(0,0,187,110) options:NSTrackingMouseEnteredAndExited|NSTrackingMouseMoved|NSTrackingActiveAlways owner:self userInfo:nil];[self addTrackingArea:_area];
}
-(NSInteger)sectorAt:(NSPoint)p{
 p.x-=(NSWidth(self.bounds)-320)/2;p.y-=(NSHeight(self.bounds)-110)/2;
 double x=p.x-91,y=55-p.y;if(hypot(x,y)<3||hypot(x,y)>85||p.x>184)return -1;
 double a=atan2(y,x)*180/M_PI;
 for(NSInteger i=0;i<_sectors.count;i++)if(fmod(a-[_sectors[i][0] doubleValue]+720,360)<[_sectors[i][1] doubleValue])return i;
 return -1;
}
-(void)mouseMoved:(NSEvent*)e{_hover=[self sectorAt:[self convertPoint:e.locationInWindow fromView:nil]];self.needsDisplay=YES;}
-(void)mouseExited:(NSEvent*)e{_hover=-1;self.needsDisplay=YES;}
-(void)mouseDown:(NSEvent*)e{
 NSInteger k=[self sectorAt:[self convertPoint:e.locationInWindow fromView:nil]];
 if(k>=0){_selected=k;_hover=-1;self.needsDisplay=YES;if(_choose)_choose();}
}
-(void)drawRect:(NSRect)r{
 NSAffineTransform*tx=[NSAffineTransform transform];[tx translateXBy:(NSWidth(self.bounds)-320)/2 yBy:(NSHeight(self.bounds)-110)/2];[tx concat];
 NSArray*list=_sectors?:@[@[@0,@69],@[@69,@111]];
 NSInteger show=_hover>=0?_hover:_selected;
 NSPoint center=NSMakePoint(91,55);
 for(NSInteger i=0;i<list.count;i++){
  double a=[list[i][0]doubleValue]*M_PI/180,s=[list[i][1]doubleValue]*M_PI/180;
  NSBezierPath*w=[NSBezierPath bezierPath];[w moveToPoint:center];
  for(int j=0;j<=100;j++){double t=a+s*j/100;[w lineToPoint:NSMakePoint(91+46*cos(t),55-46*sin(t))];}
  [w closePath];[[uiColor(mint)colorWithAlphaComponent:i==show?.3:.07]setFill];[w fill];
  if(i==show){[uiColor(mint)setStroke];w.lineWidth=1.5;[w stroke];}
  [uiColor(white)setStroke];
  for(int j=0;j<2;j++){
   double t=a+j*s,length=MIN(79,49/MAX(.01,fabs(sin(t))));
   NSBezierPath*p=[NSBezierPath bezierPath];[p moveToPoint:center];[p lineToPoint:NSMakePoint(91+length*cos(t),55-length*sin(t))];p.lineWidth=1.6;[p stroke];
  }
 }
 [uiColor(mint)setFill];[[NSBezierPath bezierPathWithOvalInRect:RECT(88,52,6,6)]fill];
 NSString*value=!_sectors?@"示意图":show<0?@"点选区域":F(@"%.3f°",[_sectors[show][1]doubleValue]);
 dimText(value,248,26,_sectors&&show>=0?19:14,mint);
 dimText(_sectors?@"点击左图选择角度":@"先选中两条直线",248,51,11,soft);
}
@end
