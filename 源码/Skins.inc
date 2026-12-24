static NSInteger skinID;
static NSArray*themeSlots[2];
static NSString*mixTheme(NSColor*c,double ratio,double neutral){
 return Hex([NSColor colorWithSRGBRed:ratio*c.redComponent+(1-ratio)*neutral green:ratio*c.greenComponent+(1-ratio)*neutral blue:ratio*c.blueComponent+(1-ratio)*neutral alpha:1]);
}
static NSArray*makeTheme(NSString*base){
 NSColor*c=C(base);double lum=c.redComponent*.213+c.greenComponent*.715+c.blueComponent*.072;
 NSColor*accent=C(mixTheme(c,MIN(1,.355/MAX(.001,lum)),0));
 return @[base,Hex(accent),mixTheme(accent,.43,.085),mixTheme(accent,.37,.34),mixTheme(accent,.017,1),mixTheme(accent,.061,1),mixTheme(accent,.115,1),mixTheme(accent,.198,1),mixTheme(accent,.34,1)];
}
static void initSkin(void){
 NSArray*old=@[@"146E5A",@"205FA9",@"7051AA",@"AD4266",@"AD501A",@"795336",@"507421",@"435567"];
 themeSlots[0]=makeTheme(hexClean([PREF stringForKey:@"wheel420"])?:old[(int)cap([PREF integerForKey:@"skin414"],0,7)]);
}
@interface CenterSkin:Key @end
@implementation CenterSkin
-(void)drawRect:(NSRect)dirty{
 NSAttributedString*t=[[NSAttributedString alloc]initWithString:@"皮肤中心" attributes:@{NSForegroundColorAttributeName:uiColor(white),NSFontAttributeName:[NSFont systemFontOfSize:13 weight:.4]}];
 CGFloat x=round((self.bounds.size.width-t.size.width-22)/2),y=NSMidY(self.bounds);
 NSImage*i=[[NSImage imageWithSystemSymbolName:@"paintpalette" accessibilityDescription:nil]copy];
 [NSGraphicsContext saveGraphicsState];NSRect r=NSMakeRect(x,round(y-8),16,16);[NSGraphicsContext.currentContext setCompositingOperation:NSCompositingOperationSourceOver];
 [i drawInRect:r fromRect:NSZeroRect operation:NSCompositingOperationSourceOver fraction:1 respectFlipped:YES hints:nil];
 [NSGraphicsContext restoreGraphicsState];[t drawAtPoint:NSMakePoint(x+22,round(y-t.size.height/2))];
}
@end
@interface ThemeWheel:NSControl
@property CGFloat hue,saturation,brightnessValue;
@property(strong) NSImage*disk;
@end
@implementation ThemeWheel
-(BOOL)isFlipped{return YES;}
-(void)drawRect:(NSRect)r{
 if(!_disk){
  int n=480;NSBitmapImageRep*b=[[NSBitmapImageRep alloc]initWithBitmapDataPlanes:NULL pixelsWide:n pixelsHigh:n bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){
   double x=(i-239.5)/240,y=(j-239.5)/240,d=hypot(x,y);if(d>1)continue;
   double h=fmod(atan2(y,x)/(2*M_PI)+1,1)*6;unsigned char*p=b.bitmapData+j*b.bytesPerRow+i*4;
   for(int k=0;k<3;k++){double u=fabs(h-2*k);p[k]=round(255*(1-d*cap(MIN(u,6-u)-1,0,1)));}p[3]=255;
  }
  _disk=[[NSImage alloc]initWithSize:NSMakeSize(240,240)];[_disk addRepresentation:b];
 }
 NSRect disk=RECT(8,8,240,240);[NSGraphicsContext saveGraphicsState];[[NSBezierPath bezierPathWithOvalInRect:disk]addClip];
 [NSColor.blackColor setFill];NSRectFill(disk);[_disk drawInRect:disk fromRect:NSZeroRect operation:NSCompositingOperationSourceOver fraction:_brightnessValue respectFlipped:YES hints:nil];[NSGraphicsContext restoreGraphicsState];
 CGFloat t=_hue*2*M_PI,x=128+120*_saturation*cos(t),y=128+120*_saturation*sin(t);
 NSBezierPath*p=[NSBezierPath bezierPathWithOvalInRect:RECT(x-6,y-6,12,12)];[NSColor.blackColor setStroke];p.lineWidth=4;[p stroke];[NSColor.whiteColor setStroke];p.lineWidth=2.5;[p stroke];
}
-(void)mouseDown:(NSEvent*)e{
 NSPoint p=[self convertPoint:e.locationInWindow fromView:nil];double x=p.x-128,y=p.y-128;
 _hue=fmod(atan2(y,x)/(2*M_PI)+1,1);_saturation=MIN(1,hypot(x,y)/120);
 [self sendAction:self.action to:self.target];self.needsDisplay=YES;
}
-(void)mouseDragged:(NSEvent*)e{[self mouseDown:e];}
@end
static NSColor*uiColor(NSString*k){
 static NSDictionary*keys;if(!keys)keys=@{@"146E5A":@1,@"418D77":@1,@"1D4238":@2,@"507368":@3,@"FCFFFC":@4,@"EFF9F3":@5,@"EFF8F2":@5,@"F0F6F2":@5,@"ECF5EF":@5,@"EAF5EF":@5,@"E6F2EB":@6,@"E1EFE6":@6,@"DAEDE3":@7,@"CFE9DD":@7,@"D5EADF":@7,@"CDEBDD":@7,@"CDE7DB":@7,@"B1D0BE":@8,@"CFE2D7":@8,@"B9D4C7":@8,@"BCD6C9":@8,@"ABCABA":@8};
 NSNumber*i=keys[k];return C(i?themeSlots[skinID][i.intValue]:k);
}
static NSColor*remapColor(NSColor*c,NSInteger old){
 if(!c)return nil;
 for(int i=1;i<=8;i++)if([c isEqual:C(themeSlots[old][i])])return C(themeSlots[skinID][i]);
 return c;
}
static void skinTree(NSView*v,NSInteger old){
 if([v isKindOfClass:ProofKey.class])return;
 if(v.layer.backgroundColor)v.layer.backgroundColor=remapColor([NSColor colorWithCGColor:v.layer.backgroundColor],old).CGColor;
 if(v.layer.borderColor)v.layer.borderColor=remapColor([NSColor colorWithCGColor:v.layer.borderColor],old).CGColor;
 if([v isKindOfClass:NSTextField.class]){
  NSTextField*l=(id)v;l.textColor=remapColor(l.textColor,old);
 }
 if([v isKindOfClass:Key.class]){
   NSButton*b=(id)v;b.contentTintColor=remapColor(b.contentTintColor,old);
   NSMutableAttributedString*s=b.attributedTitle.mutableCopy;
   if(s.length){NSColor*c=[s attribute:NSForegroundColorAttributeName atIndex:0 effectiveRange:NULL];
    if(c){[s addAttribute:NSForegroundColorAttributeName value:remapColor(c,old) range:NSMakeRange(0,s.length)];b.attributedTitle=s;}}
 }
 v.needsDisplay=YES;
 if(![v isKindOfClass:NSControl.class])for(NSView*child in v.subviews)skinTree(child,old);
}
