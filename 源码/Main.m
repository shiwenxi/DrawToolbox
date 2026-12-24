// 绘图工具箱 · macOS arm64 / AppKit
#if __has_include(<Cocoa/Cocoa.h>)
#import <Cocoa/Cocoa.h>
#import <Vision/Vision.h>
#import <QuartzCore/QuartzCore.h>
#import <ApplicationServices/ApplicationServices.h>
#else
#import "Compat.h"
#endif
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <unistd.h>
#define F(...) [NSString stringWithFormat:__VA_ARGS__]
#define PREF [NSUserDefaults standardUserDefaults]
#define APP [NSApplication sharedApplication]
#define RECT NSMakeRect
#import "Host.inc"
static NSString*toolboxVersion(void){
 return [NSBundle.mainBundle objectForInfoDictionaryKey:@"CFBundleShortVersionString"]?:@"";
}
static NSString *pathJS(void){return [root() stringByAppendingPathComponent:@"绘图工具箱.js"];}
static NSString *resource(NSString *key){return [[NSBundle mainBundle] pathForResource:key ofType:@"js"];}
static NSString *readJS(NSString*p){return [NSString stringWithContentsOfFile:p encoding:4 error:NULL];}
static NSString *hexClean(NSString *t){
 NSString*s=[[t stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] uppercaseString];
 if([s hasPrefix:@"#"])s=[s substringFromIndex:1];
 if(s.length!=6)return nil;
 for(int i=0;i<6;i++){int c=[s characterAtIndex:i];if(!((c>='0'&&c<='9')||(c>='A'&&c<='F')))return nil;}
 return s;
}
static double cap(double v,double a,double b){return v<a?a:(v>b?b:v);}
static NSColor *C(NSString*s){long x=strtol(s.UTF8String,NULL,16);return [NSColor colorWithSRGBRed:((x>>16)&255)/255. green:((x>>8)&255)/255. blue:(x&255)/255. alpha:1];}
static NSString *Hex(NSColor*col){NSColor*v=[col colorUsingColorSpace:[NSColorSpace sRGBColorSpace]];if(!v)return nil;return F(@"%02X%02X%02X",(int)round(cap(v.redComponent,0,1)*255),(int)round(cap(v.greenComponent,0,1)*255),(int)round(cap(v.blueComponent,0,1)*255));}
static NSString *inkFor(NSString*value){NSColor*a=C(value);return (a.redComponent*.299+a.greenComponent*.587+a.blueComponent*.114)>.57?@"142126":@"FFFFFF";}
static void after(double t,void(^b)(void)){[NSTimer scheduledTimerWithTimeInterval:t repeats:NO block:^(NSTimer*n){b();}];}
static BOOL copyText(NSString*s){NSPasteboard *p=[NSPasteboard generalPasteboard];[p clearContents];return [p setString:s forType:@"public.utf8-plain-text"];}
static NSString *installedError(NSString*cmd){
 NSString *src=readJS(resource(@"Engine")),*dst=pathJS();
 if(!src||![src hasPrefix:@"// DRAWBAR 2."])return @"应用资源缺失，请重新解压。";
 NSFileManager *fm=[NSFileManager defaultManager];
 if(![fm createDirectoryAtPath:root() withIntermediateDirectories:YES attributes:nil error:NULL])return @"不能写入 CDR 脚本目录。";
 NSString *current=readJS(dst);
 if([current hasPrefix:@"// DRAWBAR 2."]){
   NSString *template=[current hasPrefix:@"// DRAWBAR 2.40 · macOS · Production"]?readJS(resource(@"EnginePress")):[current hasPrefix:@"// DRAWBAR 2.39 · macOS · Production"]?readJS(resource(@"EnginePress4612")):[current hasPrefix:@"// DRAWBAR 2.38 · macOS · Production"]?readJS(resource(@"EnginePress4611")):[current hasPrefix:@"// DRAWBAR 2.37 · macOS · Production"]?readJS(resource(@"EnginePress4610")):[current hasPrefix:@"// DRAWBAR 2.36 · macOS · Production"]?readJS(resource(@"EnginePress469")):[current hasPrefix:@"// DRAWBAR 2.35 · macOS · Production"]?readJS(resource(@"EnginePress467")):[current hasPrefix:@"// DRAWBAR 2.34 · macOS · Production"]?readJS(resource(@"EnginePress466")):[current hasPrefix:@"// DRAWBAR 2.33 · macOS · Production"]?readJS(resource(@"EnginePress465")):[current hasPrefix:@"// DRAWBAR 2.32 · macOS · Production"]?readJS(resource(@"EnginePress464")):[current hasPrefix:@"// DRAWBAR 2.31 · macOS · Production"]?readJS(resource(@"EnginePress463")):[current hasPrefix:@"// DRAWBAR 2.30 · macOS · Production"]?readJS(resource(@"EnginePress462")):[current hasPrefix:@"// DRAWBAR 2.29 · macOS · Production"]?readJS(resource(@"EnginePress460")):[current hasPrefix:@"// DRAWBAR 2.27 · macOS · Ground"]?readJS(resource(@"EngineGround")):[current hasPrefix:@"// DRAWBAR 2.26 · macOS · Board"]?readJS(resource(@"EngineBoard")):[current hasPrefix:@"// DRAWBAR 2.25 · macOS · Trace"]?readJS(resource(@"EngineTrace")):[current hasPrefix:@"// DRAWBAR 2.24 · macOS · Trace"]?readJS(resource(@"EngineTrace429")):[current hasPrefix:@"// DRAWBAR 2.23 · macOS · Trace"]?readJS(resource(@"EngineTrace428")):[current hasPrefix:@"// DRAWBAR 2.22 · macOS · Trace"]?readJS(resource(@"EngineTrace426")):[current hasPrefix:@"// DRAWBAR 2.21 · macOS · Trace"]?readJS(resource(@"EngineTrace421")):[current hasPrefix:@"// DRAWBAR 2.20 · macOS · Trace"]?readJS(resource(@"EngineTrace420")):[current hasPrefix:@"// DRAWBAR 2.28 · macOS · Typeface"]?readJS(resource(@"EngineType")):[current hasPrefix:@"// DRAWBAR 2.19 · macOS · Typeface"]?readJS(resource(@"EngineType459")):[current hasPrefix:@"// DRAWBAR 2.18 · macOS · Typeface"]?readJS(resource(@"EngineType416")):[current hasPrefix:@"// DRAWBAR 2.17 · macOS · Typeface"]?readJS(resource(@"EngineType414")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · Tracking"]?readJS(resource(@"Engine411")):[current hasPrefix:@"// DRAWBAR 2.0.2"]?readJS(resource(@"Engine202")):[current hasPrefix:@"// DRAWBAR 2.4"]?readJS(resource(@"Engine24")):[current hasPrefix:@"// DRAWBAR 2.6"]?readJS(resource(@"Engine26")):[current hasPrefix:@"// DRAWBAR 2.7"]?readJS(resource(@"Engine27")):[current hasPrefix:@"// DRAWBAR 2.8"]?readJS(resource(@"Engine28")):[current hasPrefix:@"// DRAWBAR 2.9"]?readJS(resource(@"Engine29")):[current hasPrefix:@"// DRAWBAR 2.11"]?readJS(resource(@"Engine211")):[current hasPrefix:@"// DRAWBAR 2.12"]?readJS(resource(@"Engine212")):[current hasPrefix:@"// DRAWBAR 2.13"]?readJS(resource(@"Engine213")):[current hasPrefix:@"// DRAWBAR 2.14"]?readJS(resource(@"Engine214")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS\n"]?readJS(resource(@"Engine215")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · Outer"]?readJS(resource(@"Engine215Outer")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · External"]?readJS(resource(@"Engine215External")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · Triples"]?readJS(resource(@"Engine215Triples")):src;
   NSArray *pieces=[template componentsSeparatedByString:@"__TOOL_REQUEST__"];
   if(pieces.count!=2||![current hasPrefix:pieces[0]]||![current hasSuffix:pieces[1]])return @"同名脚本已改动，未覆盖。";
 }
 if([fm fileExistsAtPath:dst]&&![current hasPrefix:@"// DRAWBAR 2."]){
   if(!current||![current isEqualToString:readJS(resource(@"Legacy"))])return @"检测到自定义同名脚本，未覆盖。";
   NSString *dir=[@"~/Library/Application Support/绘图工具箱/Backups" stringByExpandingTildeInPath];
   NSString *bak=[dir stringByAppendingPathComponent:@"升级前-1.0.js"];
   if(![fm createDirectoryAtPath:dir withIntermediateDirectories:YES attributes:nil error:NULL])return @"备份目录不可用。";
   if(![fm fileExistsAtPath:bak]&&![fm copyItemAtPath:dst toPath:bak error:NULL])return @"备份旧脚本失败。";
   if(![current isEqualToString:readJS(bak)])return @"备份校验失败。";
 }
 // Only fixed, validated command tokens can reach the generated script.
 if(![cmd hasPrefix:@"CDRBOX1:"]||cmd.length>([cmd hasPrefix:@"CDRBOX1:press:"]?240000:700))return @"指令长度错误。";
 for(NSUInteger i=0;i<cmd.length;i++){
   unichar u=[cmd characterAtIndex:i];if(!u||u>127||!strchr("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789:.",u))return @"无效指令。";
 }
 if([cmd hasPrefix:@"CDRBOX1:press:"])src=readJS(resource(@"EnginePress"));
 else if([cmd hasPrefix:@"CDRBOX1:audit:"]&&[cmd containsString:@":ground:"])src=readJS(resource(@"EngineGround"));
 else if([cmd hasPrefix:@"CDRBOX1:board:"])src=readJS(resource(@"EngineBoard"));
 else if([cmd hasPrefix:@"CDRBOX1:trace:"])src=readJS(resource(@"EngineTrace"));
 else if([cmd hasPrefix:@"CDRBOX1:typeface:"])src=readJS(resource(@"EngineType"));
 else if(![cmd isEqualToString:@"CDRBOX1:eanread"])src=readJS(resource(@"Engine411"));
 NSString *next=[src stringByReplacingOccurrencesOfString:@"__TOOL_REQUEST__" withString:cmd];
 if([current isEqualToString:next])return nil;
 if(![next writeToFile:dst atomically:YES encoding:4 error:NULL]||![readJS(dst) isEqualToString:next])return @"工具箱脚本写入失败。";
 return nil;
}
#import "Bridge.inc"
#import "Palette.inc"
static const CGFloat W=352,H=79,rail=46,openWidth=360,miniWidth=462,miniH=30;
// The barcode page is the tallest design. The entire shell must keep the
// same scale even when a shorter page is displayed.
static const CGFloat maxPageHeight=714+33;
static CGFloat expandedHeight(void){return 39+ceil((maxPageHeight-39)*(openWidth-rail)/W);}
static NSString*const sharedPanelSize=@"expandedToolSize4510";
static NSString *bg=@"FCFFFC",*mint=@"146E5A",*white=@"1D4238",*soft=@"507368",*cell=@"E6F2EB";
static NSColor*uiColor(NSString*k);
static void tone(NSView*v,NSString*s,double corner){v.wantsLayer=YES;v.layer.backgroundColor=uiColor(s).CGColor;v.layer.cornerRadius=corner;v.layer.masksToBounds=YES;}
#import "Resize.inc"
@interface Bar:NSPanel
@property BOOL typeActive;
@property(copy)void(^clip)(void);
@end
@implementation Bar
// Nonactivating panels can give the first down to a field editor or WebKit's
// internal content view just to acquire focus. Give AppKit the original event once.
-(void)sendEvent:(NSEvent*)e{
 if((e.type==NSEventTypeLeftMouseDown||e.type==NSEventTypeRightMouseDown)&&
    !self.isKeyWindow&&!self.attachedSheet&&e.window==self){
  [self makeKeyWindow];
 }
 [super sendEvent:e];
}
- (BOOL)performKeyEquivalent:(NSEvent*)e{if(_typeActive&&(e.modifierFlags&NSEventModifierFlagCommand)&&[e.charactersIgnoringModifiers.lowercaseString isEqual:@"v"]&&[NSPasteboard.generalPasteboard availableTypeFromArray:@[NSPasteboardTypePNG,NSPasteboardTypeTIFF,NSPasteboardTypePDF]]){_clip();return YES;}return [super performKeyEquivalent:e];}
- (BOOL)canBecomeKeyWindow{return YES;}
- (BOOL)canBecomeMainWindow{return NO;}
@end
@interface Surface:NSView @end
@implementation Surface
- (BOOL)isFlipped{return YES;}
- (BOOL)acceptsFirstMouse:(NSEvent*)evt{return YES;}
- (void)mouseDown:(NSEvent*)event{[self.window performWindowDragWithEvent:event];}
@end
@interface PanelPopup:NSPopUpButton @end
@implementation PanelPopup
-(BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
@end
@interface PanelEntry:NSTextField @end
@implementation PanelEntry
-(BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
@end
@interface Key:NSButton @end
@implementation Key
- (BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
@end
@interface DragKey:Key
@property BOOL horizontal;
@property(copy)void(^reorder)(NSInteger,NSInteger);
@property NSPoint pressPoint,home;
@property NSInteger slot;
@property(strong) NSArray*neighbors;
@property(strong) NSTextField*positionBadge;
@property(strong) NSView*marker;
@property(copy) NSString*caption;
@property(strong) NSImage*symbol;
@property(strong) NSColor*ink;
@end
@implementation DragKey
-(void)rightMouseDown:(NSEvent*)event{
 NSMenu*m=[NSMenu new];[m addItemWithTitle:self.horizontal?@"恢复本组默认排序":@"恢复默认工具排序" action:@selector(resetOrder:) keyEquivalent:@""].target=self;
 [NSMenu popUpContextMenu:m withEvent:event forView:self];
}
-(void)resetOrder:(id)s{self.reorder(-2,0);}
-(void)mouseDown:(NSEvent*)e{
 self.pressPoint=[self.superview convertPoint:e.locationInWindow fromView:nil];
 self.home=self.frame.origin;self.slot=-1;
}
-(void)mouseDragged:(NSEvent*)e{
 NSView*railView=self.superview;
 BOOL row=self.horizontal;
 NSPoint point=[railView convertPoint:e.locationInWindow fromView:nil];
 CGFloat dy=row?point.x-self.pressPoint.x:point.y-self.pressPoint.y;
 CGFloat step=row?NSWidth(self.frame)+4:57,start=row?16:7;
 if(!self.marker){
  if(fabs(dy)<4)return;
  NSMutableArray*others=[NSMutableArray array];
  for(NSView*b in railView.subviews)if(b!=self&&[b isKindOfClass:DragKey.class])[others addObject:b];
  [others sortUsingComparator:^NSComparisonResult(NSView*a,NSView*b){return (row?NSMinX(a.frame)<NSMinX(b.frame):NSMinY(a.frame)<NSMinY(b.frame))?NSOrderedAscending:NSOrderedDescending;}];
  self.neighbors=others;
  self.marker=[[NSView alloc]initWithFrame:self.frame];tone(self.marker,@"DAEDE3",8);
  self.marker.layer.borderWidth=2;self.marker.layer.borderColor=uiColor(mint).CGColor;
  [railView addSubview:self.marker positioned:NSWindowBelow relativeTo:nil];
  self.positionBadge=[NSTextField labelWithString:@""];self.positionBadge.alignment=NSTextAlignmentCenter;
  self.positionBadge.font=[NSFont systemFontOfSize:12 weight:.45];self.positionBadge.textColor=uiColor(@"FFFFFF");
  tone(self.positionBadge,mint,7);[railView.superview addSubview:self.positionBadge positioned:NSWindowAbove relativeTo:nil];
  self.layer.zPosition=10;self.layer.borderWidth=2;self.layer.borderColor=uiColor(mint).CGColor;self.alphaValue=.84;
 }
 CGFloat y=cap((row?self.home.x:self.home.y)+dy,start,start+step*self.neighbors.count);
 [self setFrameOrigin:row?NSMakePoint(y,2):NSMakePoint(7,y)];
 NSInteger target=lround((y-start)/step);
 if(target==self.slot)return;
 self.slot=target;
 [self.marker setFrameOrigin:row?NSMakePoint(start+step*target,6):NSMakePoint(4,7+57*target)];
 self.positionBadge.frame=row?RECT(cap(y+NSWidth(self.frame)/2-65,16,NSWidth(railView.frame)-146),NSMaxY(railView.frame),130,26):RECT(50,NSMinY(railView.frame)+19+57*target,94,27);
 self.positionBadge.stringValue=F(@"%@  →  第 %ld 位",self.caption,(long)target+1);
 [NSAnimationContext runAnimationGroup:^(NSAnimationContext*c){
  c.duration=.14;c.timingFunction=[CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionEaseOut];
  NSInteger i=0;
  for(NSView*b in self.neighbors){if(i==target)i++;[[b animator] setFrameOrigin:row?NSMakePoint(start+step*i++,6):NSMakePoint(4,7+57*i++)];}
 } completionHandler:nil];
}
-(void)mouseUp:(NSEvent*)e{
 if(!self.marker){if(NSPointInRect([self convertPoint:e.locationInWindow fromView:nil],self.bounds))[self performClick:self];return;}
 [self mouseDragged:e];
 [self.marker removeFromSuperview];self.marker=nil;
 [self.positionBadge removeFromSuperview];self.positionBadge=nil;
 self.neighbors=nil;self.layer.borderWidth=0;self.alphaValue=1;self.layer.zPosition=0;
 self.reorder(self.tag,self.slot);
}
@end
@interface RailKey:DragKey @end
@implementation RailKey
-(BOOL)isFlipped{return YES;}
-(void)drawRect:(NSRect)dirty{
 NSRect b=self.bounds;CGFloat mid=NSMidX(b);
 NSDictionary*attrs=@{NSFontAttributeName:[NSFont systemFontOfSize:11 weight:.36],NSForegroundColorAttributeName:self.ink};
 NSSize text=[self.caption sizeWithAttributes:attrs];
 NSImage*im=self.symbol;NSRect optical=im.alignmentRect;
 if(NSIsEmptyRect(optical))optical=NSMakeRect(0,0,im.size.width,im.size.height);
 CGFloat top=round((b.size.height-17-5-text.height)/2);
 CGFloat k=fmin(19/optical.size.width,17/optical.size.height);
 NSRect rect=RECT(mid-NSMidX(optical)*k,top+8.5-(im.size.height-NSMidY(optical))*k,im.size.width*k,im.size.height*k);
 CGContextRef ctx=NSGraphicsContext.currentContext.CGContext;
 CGContextBeginTransparencyLayer(ctx,NULL);
 [im drawInRect:rect fromRect:NSZeroRect operation:NSCompositingOperationSourceOver fraction:1 respectFlipped:YES hints:nil];
 [self.ink setFill];NSRectFillUsingOperation(b,NSCompositingOperationSourceIn);
 CGContextEndTransparencyLayer(ctx);
 [self.caption drawAtPoint:NSMakePoint(round(mid-text.width/2),top+22) withAttributes:attrs];
}
@end
// Draw the plate values in their ICC space directly into AppKit's graphics context.
static void drawSelectionFrame(NSRect r){
 // A uniform white ring plus a dark keyline remains visible at both tonal extremes.
 for(int i=0;i<2;i++){
   CGFloat d=i?2.5:1;
   NSRect frame=RECT(r.origin.x+d,r.origin.y+d,r.size.width-2*d,r.size.height-2*d);
   NSBezierPath*path=[NSBezierPath bezierPathWithRoundedRect:frame xRadius:7-d yRadius:7-d];
   path.lineWidth=i?1:2;
   [C(i?@"192127":@"FFFFFF") setStroke];[path stroke];
 }
}
@interface ProofKey:Key
@property(nonatomic) BOOL markedSwatch;
@property(strong) NSColor *processColor;
@end
#import "Skins.inc"
@implementation ProofKey
- (BOOL)wantsUpdateLayer{return NO;}
- (void)drawRect:(NSRect)dirty{
 if(self.processColor){
   [self.processColor setFill];
   [[NSBezierPath bezierPathWithRoundedRect:self.bounds xRadius:7 yRadius:7]fill];
 }
 [super drawRect:dirty];
 if(self.markedSwatch)drawSelectionFrame(self.bounds);
}
@end
static NSButton* proofButton(NSView*v,NSRect r,id owner,SEL action){
 ProofKey*b=[[ProofKey alloc]initWithFrame:r];b.target=owner;b.action=action;b.bordered=NO;b.alignment=1;
 b.wantsLayer=YES;b.layer.cornerRadius=7;b.layer.masksToBounds=YES;b.layer.borderColor=[C(@"224D43")colorWithAlphaComponent:.18].CGColor;b.layer.borderWidth=.8;
 [v addSubview:b];return b;
}
static void paintProof(NSButton*b,NSColor*color,NSString*title,double size){
 ProofKey*p=(ProofKey*)b;p.processColor=color;
 NSString*foreground=inkFor(Hex(color)?:@"000000");
 p.title=title;
 p.attributedTitle=[[NSAttributedString alloc]initWithString:title attributes:@{@"NSColor":C(foreground),@"NSFont":[NSFont systemFontOfSize:size weight:.30]}];
 p.needsDisplay=YES;
}
#import "AnglePreview.inc"
@interface Diagram:Surface
@property(strong) NSColor *ink;
@property NSInteger axes,decimal,kind,demo;
@end
@implementation Diagram
- (void)drawRect:(NSRect)dirty{
 [uiColor(@"B1D0BE") setFill];
 for(int j=6;j<NSHeight(self.bounds);j+=12)for(int i=6;i<NSWidth(self.bounds);i+=12)[[NSBezierPath bezierPathWithRoundedRect:RECT(i,j,1,1) xRadius:.5 yRadius:.5] fill];
 CGFloat dh=_kind==13?90:110,zoom=MIN(NSWidth(self.bounds)/320,NSHeight(self.bounds)/dh);
 NSAffineTransform*center=[NSAffineTransform transform];[center translateXBy:(NSWidth(self.bounds)-320*zoom)/2 yBy:(NSHeight(self.bounds)-dh*zoom)/2];[center scaleBy:zoom];[center concat];
 if(_kind==13){[NSGraphicsContext saveGraphicsState];NSAffineTransform*tr=[NSAffineTransform transform];[tr translateXBy:0 yBy:4];[tr scaleXBy:1 yBy:.87];[tr concat];pathDemo(_demo);[NSGraphicsContext restoreGraphicsState];return;}
 if(_kind==4||_kind==5){
   BOOL dia=_kind==5;
   NSBezierPath*b=[NSBezierPath bezierPathWithRoundedRect:(dia?RECT(98,21,76,76):RECT(62,30,112,65)) xRadius:dia?38:20 yRadius:dia?38:20];
   [uiColor(@"CFE9DD") setFill];[b fill];[uiColor(@"418D77") setStroke];[b stroke];
   NSBezierPath*p=[NSBezierPath bezierPath];
   #define S(x,y,X,Y) [p moveToPoint:NSMakePoint(x,y)];[p lineToPoint:NSMakePoint(X,Y)]
   if(dia){S(109,86,190,5);S(109,86,117,83);S(109,86,112,78);S(163,32,155,35);S(163,32,160,40);}
   else{S(168,36,194,10);S(168,36,171,28);S(168,36,176,33);}
   [self.ink setStroke];[p stroke];
   NSString*sample=F(@"%@%.*f mm",dia?@"Φ":@"R",(int)_decimal,dia?60.:12.);
   [sample drawAtPoint:NSMakePoint(200,27) withAttributes:@{@"NSFont":[NSFont monospacedSystemFontOfSize:12 weight:.3],@"NSColor":self.ink}];
   return;
 }
 NSBezierPath*box=[NSBezierPath bezierPathWithRoundedRect:RECT(102,45,142,53) xRadius:6 yRadius:6];
 [uiColor(@"CFE9DD") setFill];[box fill];[uiColor(@"418D77") setStroke];[box stroke];
 NSBezierPath *line=[NSBezierPath bezierPath];
 #define L(x,y,X,Y) [line moveToPoint:NSMakePoint(x,y)];[line lineToPoint:NSMakePoint(X,Y)]
 NSDictionary *a=@{@"NSFont":[NSFont monospacedSystemFontOfSize:10 weight:.25],@"NSColor":self.ink};
 if(_axes!=2){L(102,41,102,24);L(244,41,244,24);L(102,28,244,28);L(109,25,102,28);L(109,31,102,28);L(237,25,244,28);L(237,31,244,28);
 NSString*s=F(@"%.*f mm",(int)_decimal,120.);[s drawAtPoint:NSMakePoint(173-[s sizeWithAttributes:a].width/2,10) withAttributes:a];}
 if(_axes!=1){L(98,45,77,45);L(98,98,77,98);L(81,45,81,98);L(78,51,81,45);L(84,51,81,45);L(78,92,81,98);L(84,92,81,98);
 NSString*s=F(@"%.*f mm",(int)_decimal,45.);[s drawAtPoint:NSMakePoint(74-[s sizeWithAttributes:a].width,65) withAttributes:a];}
 [self.ink setStroke];[line stroke];
}
@end
static NSTextField* label(NSView*v,NSString*t,NSRect r,double size,NSString*col,double weight){
 NSTextField*l=[NSTextField labelWithString:t];l.frame=r;l.textColor=uiColor(col);l.font=[NSFont systemFontOfSize:size weight:weight];[v addSubview:l];return l;
}
static void paint(NSButton*b,NSString*title,NSString*back,NSString*text,double size){
 tone(b,back,9);b.title=title;b.attributedTitle=[[NSAttributedString alloc]initWithString:title attributes:@{@"NSColor":uiColor(text),@"NSFont":[NSFont systemFontOfSize:size weight:.30]}];b.contentTintColor=uiColor(text);
}
@interface SortStrip:Surface
@property(copy) NSArray<NSNumber*> *pages;
@property(copy) NSString *selectionKey;
@property(copy) NSArray *buttons;
@property(copy) NSString *pref;
@end
@implementation SortStrip
-(void)moveItem:(NSInteger)from to:(NSInteger)to{
 NSMutableArray *order=[[PREF arrayForKey:self.pref] mutableCopy];
 NSArray *initial=[self.buttons valueForKey:@"tag"];
 if(from==-2||order.count!=initial.count||![[NSSet setWithArray:initial]isEqualToSet:[NSSet setWithArray:order]])order=initial.mutableCopy;
 if(from>=0){[order removeObject:@(from)];[order insertObject:@(from) atIndex:to];}
 [PREF setObject:order forKey:self.pref];
 [NSAnimationContext runAnimationGroup:^(NSAnimationContext*c){
   c.duration=.13;
   NSInteger i=0;
   for(NSNumber*n in order){
     NSButton*b=self.buttons[n.integerValue];
     NSPoint p=NSMakePoint(16+(NSWidth(b.frame)+4)*i++,6);
     if(from>=0)[b.animator setFrameOrigin:p];else [b setFrameOrigin:p];
   }
 } completionHandler:nil];
}
// Page IDs are stable across drag sorting and independent of button positions.
-(NSInteger)rememberedPage{
 NSNumber *saved=[PREF objectForKey:self.selectionKey];
 return saved&&[self.pages containsObject:saved]?saved.integerValue:self.pages.firstObject.integerValue;
}
-(BOOL)showPage:(NSInteger)page{
 self.hidden=![self.pages containsObject:@(page)];
 if(self.hidden)return NO;
 [PREF setInteger:page forKey:self.selectionKey];
 return YES;
}
-(void)configure:(NSString*)pref pages:(NSArray<NSNumber*>*)pages{
 NSAssert(pages.count==self.subviews.count,@"Each sortable tab needs a page ID");
 self.pages=pages;self.selectionKey=[pref stringByAppendingString:@".selectedPage"];
 self.pref=pref;self.buttons=self.subviews.copy;
 __weak SortStrip*w=self;
 NSInteger i=0;
 for(DragKey*b in self.buttons){
  b.horizontal=YES;b.tag=i++;b.caption=b.title;b.toolTip=@"左右拖动排序，右键恢复本组默认顺序";
  b.reorder=^(NSInteger a,NSInteger z){[w moveItem:a to:z];};
 }
 [self moveItem:-1 to:0];
}
@end
static NSButton* key(NSView*v,NSRect r,NSString*txt,NSString*symbol,id obj, SEL act,NSString*back,NSString*text){
 Key*b=[([v isKindOfClass:SortStrip.class]?[DragKey alloc]:[Key alloc]) initWithFrame:r];b.target=obj;b.action=act;b.bordered=NO;b.alignment=1;
 paint(b,txt,back,text,13);
 if(symbol){b.image=[NSImage imageWithSystemSymbolName:symbol accessibilityDescription:txt];b.imagePosition=txt.length?2:1;}
 [v addSubview:b];return b;
}
#import "EANLayout.inc"
#import "BarcodeView.inc"
#import "Vision.inc"
#import "PhotoBars.inc"
static NSTextField *entry(NSView*v,NSRect f,NSString*text,id obj,SEL action){
 NSView*wrap=[[NSView alloc]initWithFrame:f];tone(wrap,@"FFFFFF",8);wrap.layer.borderWidth=1;wrap.layer.borderColor=uiColor(@"CFE2D7").CGColor;[v addSubview:wrap];
 NSTextField*t=[((action==@selector(refreshBarcode:)||action==@selector(searchFont:))?[LiveNumber alloc]:[PanelEntry alloc]) initWithFrame:RECT(5,(f.size.height-18)/2,f.size.width-10,19)];
 t.bezeled=NO;t.drawsBackground=NO;t.editable=YES;t.selectable=YES;t.font=[NSFont monospacedSystemFontOfSize:13 weight:.15];t.textColor=uiColor(white);t.alignment=1;t.stringValue=text;t.target=obj;t.action=action;[wrap addSubview:t];return t;
}
static NSPopUpButton* popup(NSView*v,double x,double y,double w,NSArray*list,NSInteger def,id obj){
 NSPopUpButton*p=[[PanelPopup alloc]initWithFrame:RECT(x,y,w,28) pullsDown:NO];[p addItemsWithTitles:list];[p selectItemAtIndex:cap(def,0,list.count-1)];p.target=obj;p.action=@selector(settings:);[v addSubview:p];return p;
}
static void rule(NSView*v,CGFloat y){NSView*l=[[NSView alloc]initWithFrame:RECT(14,y,W-28,1)];tone(l,@"D5EADF",0);[v addSubview:l];}
#import "AppDrag.inc"
#import "TypeUI.inc"
#if !__has_include(<Cocoa/Cocoa.h>)
@interface NSSlider:NSControl
@property double doubleValue,minValue,maxValue;
@property(getter=isContinuous) BOOL continuous;
@end
@interface NSPopUpButton(Audit)
- (void)removeAllItems;
@end
#endif
@interface PanelWebView:WKWebView @end
@implementation PanelWebView
-(BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
@end
@interface PanelSlider:NSSlider @end
@implementation PanelSlider
-(BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
@end
#import "StudioImages.inc"
#import "QR.inc"
@interface Controller:NSObject<NSApplicationDelegate,WKScriptMessageHandler,NSWindowDelegate>{
 BOOL fetchingArt;
 void (^restoreLogoClipboard)(void);
 CGFloat panelZoom,baseHeight;NSArray<ResizeGrip*>*grips;CGFloat logicalHeight;NSMapTable*designRects;ThemeWheel*wheel;NSSlider*lightness;Surface*skinPage;NSInteger previousSkinPage;TypeFinder*finder;Surface *shell,*railView,*topStrip,*mini,*hostBar;RailKey *nav[9];WKWebView*studio;NSButton*processTab;BOOL studioReady;NSInteger studioKind;NSButton*quickKeys[9],*groundLock;NSPanel*boardZoom;WKWebView*board;BOOL boardRead;NSButton*miniPin;NSInteger lastPage;NSPoint foldOrigin,openOrigin;BOOL rememberFold;
 int hostKind;NSRunningApplication*hostApp;NSPopUpButton*hostPicker;NSTextField*hostLabel,*cdrLabel,*measureType;
 NSSegmentedControl*pathMode;NSTextField*pathInfo;NSButton *lineTab,*angleTab,*pathTab;NSPopUpButton *pathStart,*pathDir,*angleType;SortStrip*subMeasure,*subColor,*subCode;NSButton*qrTab;Surface*mixer;
 NSButton *measureGroup,*colorGroup,*groundTab,*originChip,*resultChip,*commitMix,*mixBack,*pickRow,*mixReset;
 NSTextField *mixTitle,*mixInfo,*mixResultLabel,*mixHint,*channels[4],*mixPrompt;
 NSSlider*sliders[4];NSPopUpButton*mixPalette;
 Ink4 groundInk,mixInk;
 NSString *targetInk;
 BOOL chooseDestination,mixPicking;
 Surface*auditPage;
 NSButton *auditTab,*chips[6],*lines[6],*selectBtn;
 NSPopUpButton *areaMenu,*filterMenu,*partMenu;
 NSTextField *overview,*countsLabel,*auditPageNo,*detailLabel,*emptyLabel;
 NSArray *auditRows,*visibleRows,*auditChoice;
 NSString *auditHash,*auditToken,*summaryText;
 NSInteger batchIndex,auditChange;
 Surface*barcodePage;NSButton *eanTab,*checkKey,*newEAN,*editEAN;
 BarcodeView*barcodePreview;NSTextField*numberBox,*sizesEAN[6],*barcodeNote,*frameHeight,*frameWidth;NSButton*lockEAN[8],*autoEAN[8],*centerKey;BOOL centerEAN;NSTextField*digitBox[4];unsigned eanLocks,eanAuto;double layoutEAN[9],originalEAN[9];int pendingSize,lastSize;NSString*layoutError;
 NSTextField*fontSearch;Surface*fontList;NSArray*fontFamilies;NSButton*fontMatches[6];
 BOOL scanningEAN;NSOperationQueue*visionQueue;
 NSPopUpButton*barcodeFont;NSString*correctEAN,*typeLayout;BOOL readingEAN,externalEAN;double photoW,photoH;NSInteger eanChange;
 Bar*panel,*dragPanel;Surface*rootView,*measureView,*colorView,*helpView;
 NSButton *objectColorKey,*sampleColorKey,*toggle,*palTab,*radTab,*diaTab,*runBtn,*measureBtn,*pin,*seedKey,*inkKey,*schemeButtons[20],*choiceBtn,*libraries[5];
 NSTextField *inkEntry,*status,*gap,*seedEntry,*chosenLabel,*sourceLabels[4],*rowNames[4],*pageLabel,*heading,*access,*kindTitle,*scopeTitle,*axisTitle,*hint;
 NSPopUpButton *corner,*scope,*axis,*precision,*font;
 NSColorSpace*pressSpace;NSArray*pressFiles;NSPopUpButton*pressMenu;
 Ink4 plates[4][5],seedPlate,measurePlate;NSButton*inkSwatch[10];
 AnglePreview*angleView;BOOL readingAngle;Diagram*diagram;Surface*linePanel;NSTextField*lineStats[4],*lineDegrees,*lineLength,*lineCount;NSPopUpButton*lineAnchor,*lineUnit;BOOL readingLine;
 NSInteger pickTicket,pickChange;BOOL picking;
 NSInteger mode,selectedRow,selectedIndex,library,pageFor[5];
 NSString *seed,*ink;NSArray *palettes[4];Surface *seedView,*pageView;

 NSButton *recordButton,*confirmButton,*modeButton;NSTextField*recordHint;
 id monitor,leaderMonitor;BOOL sawLeaderDrag;NSUInteger leaderTicket,qrTicket;BOOL recording;NSString*candidateKey,*queuedKey,*applyingKey;
 NSData*verifiedWorkspace;NSTask*setupTask;BOOL readyKey;NSTextField*setupInfo;
 BOOL busy,stick,choosingInk,requestingColor;
 NSColorSampler *sampler;
}
- (void)setMainInk:(Ink4)value;
@end
@implementation Controller
#import "SkinCenter.inc"
#import "Studio.inc"
#import "Board.inc"
#import "Shell.inc"
- (void)applicationDidFinishLaunching:(NSNotification*)note{
 detectCDR();
 APP.appearance=[NSAppearance appearanceNamed:@"NSAppearanceNameAqua"];
 NSMenu *menu=[NSMenu new];NSMenuItem*appItem=[NSMenuItem new];[menu addItem:appItem];NSMenu *am=[[NSMenu alloc]initWithTitle:@"绘图工具箱"];appItem.submenu=am;
 [am addItemWithTitle:@"显示工具栏" action:@selector(reveal:) keyEquivalent:@"0"].target=self;
 [am addItemWithTitle:@"重置工具栏位置" action:@selector(reset:) keyEquivalent:@"r"].target=self;
 [am addItemWithTitle:@"设置" action:@selector(help:) keyEquivalent:@"?"].target=self;
 [am addItemWithTitle:@"退出绘图工具箱" action:@selector(terminate:) keyEquivalent:@"q"];
 NSMenuItem*ed=[NSMenuItem new];[menu addItem:ed];ed.submenu=[[NSMenu alloc]initWithTitle:@"编辑"];
 [ed.submenu addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
 [ed.submenu addItemWithTitle:@"复制" action:@selector(copy:) keyEquivalent:@"c"];
 [ed.submenu addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
 [ed.submenu addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];APP.mainMenu=menu;
 if(![PREF objectForKey:@"migrated"]){
   NSDictionary*prior=[PREF persistentDomainForName:@"com.shiwenxi.drawbar.keys"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v24"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v231"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v23"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v22"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar"];
   NSArray*names=@[@"gap",@"dp",@"font",@"scope",@"axes",@"ink",@"seed",@"seedCMYK",@"previewICC",@"corner",@"trigger",@"shortcutSpec",@"localInkBooks",@"groundCMYK",@"measureCMYK",@"eanFont",@"eanValue",@"eanModule",@"eanSize0",@"eanSize1",@"eanSize2",@"eanSize3",@"eanSize4",@"eanSize5",@"eanDigit0",@"eanDigit2",@"eanDigit3",@"eanPitch"];
   for(int i=0;i<names.count;i++){NSString*k=names[i];if(prior[k])[PREF setObject:prior[k] forKey:k];}
   [PREF setObject:@"1" forKey:@"migrated"];
 }
 seed=hexClean([PREF stringForKey:@"seed"])?:@"367BAC";ink=hexClean([PREF stringForKey:@"ink"])?:@"18B9C6";
 panel=[[Bar alloc]initWithContentRect:RECT(0,0,miniWidth,miniH) styleMask:NSWindowStyleMaskNonactivatingPanel backing:2 defer:NO];
 panel.title=@"绘图工具箱";panel.floatingPanel=YES;panel.becomesKeyOnlyIfNeeded=YES;panel.hidesOnDeactivate=NO;panel.level=3;
 panel.collectionBehavior=1|16|64|256;panel.opaque=NO;panel.hasShadow=YES;panel.backgroundColor=[NSColor clearColor];[panel setReleasedWhenClosed:NO];
 baseHeight=miniH;panelZoom=[PREF objectForKey:@"panelZoom423"]?cap([PREF doubleForKey:@"panelZoom423"],.75,2):1;
 initSkin();[self buildShell];[self observeLeaderMoves];
 __weak Controller*owner=self;
 NSMutableArray*edges=[NSMutableArray array];
 for(NSNumber*n in @[@1,@2,@4,@8,@3,@6]){
   ResizeGrip*grip=[ResizeGrip new];grip.axes=n.integerValue;
   [shell addSubview:grip];grip.toolTip=@"拖边调整宽或高 · 左右下角自由调整 · 双击恢复";
   grip.resize=^(NSRect frame,NSInteger axes){[owner resizeTool:frame axes:axes];};
   [edges addObject:grip];
 }
 grips=edges;
 subMeasure=[[SortStrip alloc]initWithFrame:RECT(0,H,W,40)];[rootView addSubview:subMeasure];
 subColor=[[SortStrip alloc]initWithFrame:RECT(0,H,W,40)];[rootView addSubview:subColor];
 measureBtn=key(subMeasure,RECT(16,6,50,30),@"标尺",nil,self,@selector(metrics:),cell,white);
 radTab=key(subMeasure,RECT(70,6,50,30),@"R角",nil,self,@selector(radiusPage:),cell,white);
 diaTab=key(subMeasure,RECT(124,6,50,30),@"直径",nil,self,@selector(diaPage:),cell,white);
 lineTab=key(subMeasure,RECT(178,6,50,30),@"线段",nil,self,@selector(linePage:),cell,white);
 angleTab=key(subMeasure,RECT(232,6,50,30),@"角度",nil,self,@selector(anglePage:),cell,white);
 pathTab=key(subMeasure,RECT(286,6,50,30),@"路径",nil,self,@selector(pathPage:),cell,white);
 palTab=key(subColor,RECT(16,6,104,30),@"配色",nil,self,@selector(colors:),cell,white);
 auditTab=key(subColor,RECT(124,6,104,30),@"统计",nil,self,@selector(auditToggle:),cell,white);
 groundTab=key(subColor,RECT(232,6,104,30),@"画板底色",nil,self,@selector(ground:),cell,white);
 processTab=key(subMeasure,RECT(286,6,42,30),@"工艺",nil,self,@selector(processPage:),cell,white);
 NSArray*oldTabs=[PREF arrayForKey:@"measureOrder451"];if(oldTabs.count==6)[PREF setObject:[oldTabs arrayByAddingObject:@6] forKey:@"measureOrder451"];
 [subMeasure configure:@"measureOrder451" pages:@[@1,@4,@5,@14,@12,@13,@16]];
 [subColor configure:@"colorOrder451" pages:@[@2,@7,@9]];
 measureView=[[Surface alloc]initWithFrame:RECT(0,H+40,W,401)];[rootView addSubview:measureView];
 colorView=[[Surface alloc]initWithFrame:RECT(0,H+40,W,567)];[rootView addSubview:colorView];
 subCode=[[SortStrip alloc]initWithFrame:RECT(0,H,W,40)];[rootView addSubview:subCode];
 eanTab=key(subCode,RECT(16,6,158,30),@"条码",nil,self,@selector(eanPage:),cell,white);
 qrTab=key(subCode,RECT(178,6,158,30),@"二维码",nil,self,@selector(qrPage:),cell,white);
 [subCode configure:@"barcodeOrder4612" pages:@[@6,@20]];
 barcodePage=[[Surface alloc]initWithFrame:RECT(0,H+40,W,605)];[rootView addSubview:barcodePage];
 helpView=[[Surface alloc]initWithFrame:RECT(0,H,W,456)];[rootView addSubview:helpView];
 seedPlate=storedPlate(@"seedCMYK",seed);measurePlate=storedPlate(@"measureCMYK",ink);
 // The installer commits its record before returning to the UI.
 NSString*record=readJS([F(@"~/Library/Application Support/绘图工具箱/Backups/Setup%@/active",[cdrYear isEqualToString:@"2025"]?@"":cdrYear) stringByExpandingTildeInPath]);
 NSArray*fields=[record componentsSeparatedByString:@" "];
 if(fields.count==5&&parseKey(fields[4],NULL,NULL)){
   [PREF setObject:fields[4] forKey:@"shortcutSpec"];
   if(!same(choice(),@"手动"))[PREF setObject:keyName(fields[4]) forKey:@"trigger"];
 }
 [self buildColor];[self buildMeasure];[self buildLines];[self buildHelp];[self buildBarcode];[self buildAudit];[self buildMixer];
 status=label(rootView,@"",RECT(13,0,W-24,20),11,soft,.1);status.maximumNumberOfLines=1;status.lineBreakMode=NSLineBreakByTruncatingTail;
 [self reset:nil];if([PREF objectForKey:@"barX"]){[self place:[PREF doubleForKey:@"barX"] top:[PREF doubleForKey:@"barTop"] height:miniH];}
 [self display:[[NSFileManager defaultManager]fileExistsAtPath:pathJS()]?0:3];[panel orderFrontRegardless];
 [self route:nil];[self startSetup:@"probe"];
 [[[NSWorkspace sharedWorkspace]notificationCenter] addObserver:self selector:@selector(route:) name:NSWorkspaceDidActivateApplicationNotification object:nil];
 [NSTimer scheduledTimerWithTimeInterval:.55 repeats:YES block:^(NSTimer*t){
   [self route:nil];[self checkQueue];if(self->mode==3)[self refreshKey];
 }];

}
#import "PanelLayout.inc"
- (void)place:(double)x top:(double)y height:(double)height{
 baseHeight=height;BOOL small=height==miniH;
 CGFloat reference=small?miniH:expandedHeight();
 NSSize size=NSMakeSize(round((small?miniWidth:openWidth)*panelZoom),round(reference*panelZoom));
 if(!small){
  NSString*saved=[PREF stringForKey:sharedPanelSize];
  if(!saved.length){
   // Migrate once from the first pane opened after the upgrade.
   NSInteger group=!subMeasure.hidden?1:!subColor.hidden?2:mode==11?3:mode;
   saved=[PREF stringForKey:F(@"toolSize457_%ld",(long)group)];
   [PREF setObject:saved.length?saved:NSStringFromSize(size) forKey:sharedPanelSize];
  }
  if(saved.length)size=NSSizeFromString(saved);
 }
 NSScreen*screen=NSScreen.mainScreen;
 for(NSScreen*test in NSScreen.screens)if(NSPointInRect(NSMakePoint(x+size.width/2,y-20),test.frame)){screen=test;break;}
 NSRect f=screen.visibleFrame;
 CGFloat w=cap(size.width,270,f.size.width-6),h=cap(size.height,small?20:ceil(expandedHeight()*.75),f.size.height-6);
 x=cap(x,f.origin.x+3,NSMaxX(f)-w-3);y=cap(y,f.origin.y+h+2,NSMaxY(f)-3);
 NSRect target=RECT(x,y-h,w,h);
 [CATransaction begin];[CATransaction setDisableActions:YES];
 if(!NSEqualRects(panel.frame,target))[panel setFrame:target display:NO];

 CGFloat zoom=MIN(w/(small?miniWidth:openWidth),h/reference);
 zoom=MIN(zoom,MAX(1,panelZoom));
 CGFloat sw=w/zoom,sh=h/zoom,dw=MAX(0,sw-openWidth),dh=MAX(0,sh-baseHeight);
 NSRect shellBounds=RECT(0,0,sw,sh);
 if(!NSEqualRects(shell.bounds,shellBounds))shell.bounds=shellBounds;
 if(!small){
  CGFloat scale=(openWidth-rail)/W,extra=dw/scale,more=dh/scale;
  topStrip.frame=RECT(0,0,sw,39);
  [pin setFrameOrigin:NSMakePoint(289+dw,5)];[toggle setFrameOrigin:NSMakePoint(323+dw,5)];
  NSRect sidebar=RECT(0,39,rail,sh-40);
  if(!NSEqualRects(railView.frame,sidebar))railView.frame=sidebar;
  rootView.frame=RECT(rail,39-39*scale,(W+extra)*scale,(logicalHeight+more)*scale);
  rootView.bounds=RECT(0,0,W+extra,logicalHeight+more);
  hostBar.frame=RECT(14,43,324+extra,31);hostLabel.frame=RECT(122,7,193+extra,18);
  status.frame=RECT(15,logicalHeight+more-24,W+extra-42,18);
  [self layoutTools];
  if(mode>=16){CGFloat y=H+((mode==16||mode==20)?40:0);studio.frame=RECT(0,y,W+extra,logicalHeight+more-y-27);}
  if(mode==10)[finder layoutWidth:extra height:more];
  if(mode==15){
   if(board.superview==rootView)board.frame=RECT(0,H,W+extra,590+more);
   status.frame=RECT(15,logicalHeight+more-24,W+extra-42,18);
  }
 }
 for(ResizeGrip*g in grips){
  g.hidden=small;
  switch(g.axes){
   case 1:g.frame=RECT(sw-6,6,6,MAX(0,sh-27));break;
   case 2:g.frame=RECT(24,sh-6,MAX(0,sw-48),6);break;
   case 4:g.frame=RECT(0,5,5,MAX(0,sh-28));break;
   case 8:g.frame=RECT(6,0,sw-12,5);break;
   case 6:g.frame=RECT(1,sh-23,23,22);break;
   default:g.frame=RECT(sw-24,sh-23,23,22);
  }
  [panel invalidateCursorRectsForView:g];
 }
 [CATransaction commit];[panel displayIfNeeded];
}
- (void)resizeTool:(NSRect)frame axes:(NSInteger)axes{
 NSRect before=panel.frame,f=(panel.screen?:NSScreen.mainScreen).visibleFrame;
 CGFloat x=before.origin.x,y=NSMaxY(before);
 if(axes){
  CGFloat w=cap(round(frame.size.width),270,f.size.width-6),h=cap(round(frame.size.height),ceil(expandedHeight()*.75),f.size.height-6);
  if(axes==6){
   w=MIN(w,NSMaxX(before)-NSMinX(f)-3);
   h=MIN(h,NSMaxY(before)-NSMinY(f)-2);
  }
  if(axes&4)x=NSMaxX(before)-w;
  if(axes&8)y=NSMinY(before)+h;
  [PREF setObject:NSStringFromSize(NSMakeSize(w,h)) forKey:sharedPanelSize];
 }else{
  [PREF setObject:NSStringFromSize(NSMakeSize(openWidth,expandedHeight())) forKey:sharedPanelSize];
 }
 [self place:x top:y height:baseHeight];rememberFold=NO;
}
- (void)reset:(id)sender{NSRect f=[NSScreen mainScreen].visibleFrame;
 [self place:f.origin.x+f.size.width-panel.frame.size.width-(f.size.width>=1600?378:40) top:f.origin.y+f.size.height-69 height:baseHeight];}
- (void)applicationWillTerminate:(NSNotification*)n{if(restoreLogoClipboard)restoreLogoClipboard();NSPoint a=NSMakePoint(panel.frame.origin.x,NSMaxY(panel.frame));if(mode&&rememberFold&&NSEqualPoints(openOrigin,a))a=foldOrigin;[PREF setDouble:a.x forKey:@"barX"];[PREF setDouble:a.y forKey:@"barTop"];}
- (void)display:(NSInteger)n{
 NSInteger old=mode;
 if(recording&&n!=3)[self cancelRecording];
 if(mode==20&&n!=20){qrTicket++;scanningEAN=NO;pickTicket++;}if(mode==6&&n!=6){[self hideFontList];pickTicket++;readingEAN=scanningEAN=NO;}
 if(mode!=n&&(mode==7||mode>=8)){pickTicket++;mixPicking=NO;}
 // Batch replacement is a transient editor under Statistics.
 BOOL m=[subMeasure showPage:n];
 [subColor showPage:n==8?7:n];[subCode showPage:n];
 paint(eanTab,@"条码",n==6?mint:cell,n==6?@"FFFFFF":white,13);
 paint(qrTab,@"二维码",n==20?mint:cell,n==20?@"FFFFFF":white,13);
 mixer.hidden=n!=8&&n!=9;
 if(n!=7)chooseDestination=NO;
 if(n==8||n==9)mixer.frame=RECT(0,H+40,W,436);
 mode=n;if(n>=16)[self openStudio];else if(studioReady)[self syncStudio];studio.hidden=n<16;paint(processTab,@"工艺",n==16?mint:cell,n==16?@"FFFFFF":white,13);if(n==15)[self openBoard];board.hidden=n!=15;auditPage.hidden=n!=7;barcodePage.hidden=n!=6;measureView.hidden=!m||n==14||n==16;linePanel.hidden=n!=14;colorView.hidden=n!=2;helpView.hidden=n!=3;status.hidden=n==0||n==10||n==11;if(n==11)[self renderSkins];skinPage.hidden=n!=11;
 CGFloat height=n>=16?704:n==15?696:m?512:n==2?670:n==7?551:n==8?546:n==9?546:n==6?maxPageHeight-33:n==3?519:n==10?666:n==11?430:miniH;
 toggle.image=[NSImage imageWithSystemSymbolName:n?@"chevron.up":@"chevron.down" accessibilityDescription:@"折叠"];
 paint(measureBtn,@"标尺",n==1?mint:cell,n==1?@"FFFFFF":white,13);
 paint(radTab,@"R角",n==4?mint:cell,n==4?@"FFFFFF":white,13);
 paint(diaTab,@"直径",n==5?mint:cell,n==5?@"FFFFFF":white,13);
 paint(palTab,@"配色",n==2?mint:cell,n==2?@"FFFFFF":white,13);
 paint(auditTab,@"统计",(n==7||n==8)?mint:cell,(n==7||n==8)?@"FFFFFF":white,13);
 paint(groundTab,@"画板底色",n==9?mint:cell,n==9?@"FFFFFF":white,13);
 paint(angleTab,@"角度",n==12?mint:cell,n==12?@"FFFFFF":white,13);
 paint(pathTab,@"路径",n==13?mint:cell,n==13?@"FFFFFF":white,13);
 diagram.kind=n;diagram.needsDisplay=YES;
 kindTitle.stringValue=n==4?@"圆角与半径":n==5?@"正圆直径":@"标尺设置";
 scope.hidden=axis.hidden=axisTitle.hidden=n!=1;corner.hidden=n!=4;
 scopeTitle.hidden=n==5;scopeTitle.stringValue=n==4?@"矩形角位":@"范围";
 hint.hidden=n!=4&&n!=5;
 hint.frame=n==4?RECT(181,191,160,23):RECT(16,180,320,28);
 hint.stringValue=n==4?@"支持转曲圆角和正圆":@"选择正圆或转曲正圆，逐个标注直径";
 paint(runBtn,n==4?@"标注 R 角 / 半径":n==5?@"标注 Φ 直径":@"标注宽高",mint,@"FFFFFF",14);
 pathMode.hidden=n!=13;pathInfo.hidden=YES;diagram.hidden=n==12;
 diagram.frame=n==13?RECT(16,78,320,90):RECT(16,45,320,110);
 angleView.hidden=n!=12;if(n!=12)[angleView reset];
 pathStart.hidden=pathDir.hidden=n!=13;angleType.hidden=n!=12;paint(lineTab,@"线段",n==14?mint:cell,n==14?@"FFFFFF":white,13);
 if(n==12||n==13){
  BOOL unfold=n==13;kindTitle.stringValue=unfold?@"路径长度与展开":@"两线夹角";
  scopeTitle.stringValue=unfold?@"展开起点":@"角度类型";axisTitle.hidden=!unfold;axisTitle.stringValue=@"展开方向";
  paint(runBtn,unfold?@"展开路径并标注总长":@"标注两线夹角",mint,@"FFFFFF",14);
 }else axisTitle.stringValue=@"方向";
 [self refreshKey];
 if(n)height+=33;
 [self layoutShell:n height:height previous:old];
 status.toolTip=nil;status.stringValue=n==2?@"CMYK 百分比 · 填充和插入色卡均使用四色":n==3?@"每次重启 CDR 后选一次绘图工具箱，可关脚本页。":@"选中图形后点标注，颜色和字号共用。";
 if(n>=16)status.stringValue=n==20?@"二维码 · 本机识别，保留四格白边":n==16?@"选择图形后点击工艺 · 不生成印刷通道":n==17?@"本机视觉对比 · 长边最多 2200 px":n==18?@"Photoshop 专色 · 请先预览":@"模板自动记忆 · 点击预览放大";
 if(n==15)status.stringValue=@"边距与咬口叠加 · 拖动左栏排序，右键恢复";
 if(n==12)[self angleModeChanged:nil];
 if(n==13)[self setPathMode:nil];
 if(n==14){[self clearLineStats];status.stringValue=@"CDR · 单选直线，延伸相交请选两条。";}
 if(n==8||n==9)[self prepareMix];
 if(n==7){[self renderAudit];[self message:@"选择颜色后可批量替换或插入色卡"]; }
 if(n==6)[self refreshBarcode:nil];
}
- (void)message:(NSString*)s{if(mode==10&&finder){[finder note:s];return;}if(!mode){mini.toolTip=s;return;}status.stringValue=s;status.toolTip=s;}
- (void)pin:(id)s{stick=!stick;panel.level=stick?3:0;pin.image=[NSImage imageWithSystemSymbolName:stick?@"pin.fill":@"pin" accessibilityDescription:@"置顶"];pin.contentTintColor=uiColor(stick?mint:soft);miniPin.image=pin.image;miniPin.contentTintColor=pin.contentTintColor;}
- (void)toggle:(id)s{[self display:mode?0:(lastPage?:subMeasure.rememberedPage)];}
- (void)measureGroup:(id)s{[self display:subMeasure.hidden?subMeasure.rememberedPage:0];}
- (void)colorGroup:(id)s{[self display:subColor.hidden?subColor.rememberedPage:0];}
- (void)ground:(id)s{[self display:mode==9?0:9];}
- (void)metrics:(id)s{[self display:mode==1?0:1];}
- (void)radiusPage:(id)s{[self display:mode==4?0:4];}
- (void)anglePage:(id)s{[self display:12];}
- (void)pathPage:(id)s{[self display:13];}
- (void)diaPage:(id)s{[self display:mode==5?0:5];}
- (void)barcodes:(id)s{[self display:subCode.hidden?subCode.rememberedPage:0];}
-(void)eanPage:(id)s{[self display:6];}
-(void)qrPage:(id)s{[self display:20];}
- (void)colors:(id)s{[self display:mode==2?0:2];}
- (void)help:(id)s{[self display:mode==3?0:3];}
- (void)reveal:(id)s{[(boardZoom.visible?boardZoom:panel) orderFrontRegardless];}
- (BOOL)applicationShouldHandleReopen:(NSApplication*)app hasVisibleWindows:(BOOL)flag{[self reveal:nil];return YES;}
#import "Recorder.inc"
#import "Setup.inc"
- (void)buildHelp{
 Surface*v=helpView;
 label(v,@"设置",RECT(16,14,55,26),17,white,.4);label(v,F(@"%@ / Mac",toolboxVersion()),RECT(73,18,110,20),12,soft,.16);
 CenterSkin*sk=[[CenterSkin alloc]initWithFrame:RECT(220,11,116,31)];sk.bordered=NO;sk.target=self;sk.action=@selector(skinCenter:);[sk setAccessibilityLabel:@"皮肤中心"];tone(sk,cell,8);[v addSubview:sk];
 access=label(v,@"",RECT(16,50,320,22),13,mint,.35);
 recordHint=label(v,@"",RECT(16,73,323,21),11,soft,.1);
 recordButton=key(v,RECT(16,98,224,34),@"",nil,self,@selector(beginRecording:),cell,white);
 [recordButton setAccessibilityLabel:@"录入脚本快捷键"];
 confirmButton=key(v,RECT(248,98,88,34),@"确定",nil,self,@selector(confirmRecording:),mint,@"FFFFFF");
 modeButton=key(v,RECT(16,141,320,32),@"",nil,self,@selector(toggleKey:),cell,white);
 [self refreshRecorder];
 key(v,RECT(16,183,200,32),@"打开 macOS 辅助功能设置",nil,self,@selector(permissions:),mint,@"FFFFFF");
 key(v,RECT(223,183,113,32),@"定位本应用",nil,self,@selector(locateApp:),cell,white);
 label(v,@"将弹窗中的图标拖入辅助功能列表，再开启权限。",RECT(16,217,324,21),12,mint,.14);
 label(v,@"AI / PS 直接执行，首次使用请允许系统自动化。",RECT(16,238,324,21),12,soft,.14);
 cdrLabel=label(v,@"CDR 安装与维护",RECT(16,269,320,22),13,white,.35);
 key(v,RECT(16,295,320,33),@"一键安装与配置",nil,self,@selector(installTools:),mint,@"FFFFFF");
 key(v,RECT(16,335,157,31),@"修复安装",nil,self,@selector(repairTools:),cell,white);
 key(v,RECT(180,335,156,31),@"恢复原配置",nil,self,@selector(restoreTools:),cell,white);
 setupInfo=label(v,@"请先退出 CDR，安装前会自动备份。",RECT(16,373,323,22),11,mint,.1);
 key(v,RECT(16,406,157,33),@"重置位置",nil,self,@selector(reset:),cell,white);
 key(v,RECT(180,406,156,33),@"退出工具箱",nil,APP,@selector(terminate:),cell,white);
}
- (void)refreshKey{
 if(access)access.stringValue=F(@"CDR  %@  ·  %@",readyKey?choice():@"手动",!readyKey||same(choice(),@"手动")?@"只写参数":CGPreflightPostEventAccess()?@"允许发键":@"未授权，仅写参数");
}
- (void)toggleKey:(id)s{
 if(!readyKey){[self message:@"请先设置快捷键，或点击一键安装与配置。"];return;}
 NSString*k=choice();
 [PREF setObject:(same(k,@"手动")?keyName(savedKey()):@"手动") forKey:@"trigger"];
 [self refreshKey];
}
- (void)showDragPanel{
 if(!dragPanel){
   dragPanel=[[Bar alloc]initWithContentRect:RECT(0,0,284,108) styleMask:NSWindowStyleMaskNonactivatingPanel backing:2 defer:NO];
   dragPanel.title=@"绘图工具箱";dragPanel.level=4;dragPanel.floatingPanel=YES;
   dragPanel.hidesOnDeactivate=NO;dragPanel.collectionBehavior=panel.collectionBehavior;
   dragPanel.opaque=NO;dragPanel.backgroundColor=[NSColor clearColor];dragPanel.hasShadow=YES;
   Surface*v=[[Surface alloc]initWithFrame:RECT(0,0,284,108)];dragPanel.contentView=v;
   tone(v,bg,12);v.layer.borderColor=C(@"BCD6C9").CGColor;v.layer.borderWidth=1;
   AppDragIcon*icon=[[AppDragIcon alloc]initWithFrame:RECT(10,14,80,80)];
   icon.icon=[[NSWorkspace sharedWorkspace]iconForFile:[[NSBundle mainBundle]bundlePath]];
   icon.toolTip=@"按住图标，拖到辅助功能列表";[icon setAccessibilityLabel:icon.toolTip];[v addSubview:icon];
   label(v,@"绘图工具箱",RECT(98,15,130,23),16,white,.38);
   label(v,@"把左侧图标拖入辅助功能列表",RECT(98,44,185,20),12,mint,.15);
   label(v,@"然后开启绘图工具箱的开关",RECT(98,67,180,20),12,soft,0);
   key(v,RECT(250,7,26,26),@"",@"xmark",dragPanel,@selector(orderOut:),bg,soft);
 }
 NSRect f=(panel.screen?:[NSScreen mainScreen]).visibleFrame;
 CGFloat x=panel.frame.origin.x < f.origin.x+f.size.width/2 ? f.origin.x+f.size.width-300 : f.origin.x+16;
 [dragPanel setFrameOrigin:NSMakePoint(x,f.origin.y+f.size.height-132)];
 [dragPanel orderFrontRegardless];
}
- (void)permissions:(id)s{
 BOOL ok=[[NSWorkspace sharedWorkspace]openURL:[NSURL URLWithString:@"x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"]];
 [self showDragPanel];
 [self refreshKey];
 [self message:ok?@"将弹窗中的图标拖到辅助功能列表。":@"请打开系统设置 → 隐私与安全性 → 辅助功能。"];
}
- (void)locateApp:(id)s{
 BOOL ok=[[NSWorkspace sharedWorkspace]selectFile:[[NSBundle mainBundle]bundlePath] inFileViewerRootedAtPath:@""];
 [self message:ok?@"已在访达定位，可拖入辅助功能列表。":@"请在应用程序中选择绘图工具箱。"];
}


#import "Mixer.inc"
#import "Audit.inc"
#import "Search.inc"
#import "EANControls.inc"
#import "Barcode.inc"
#import "LinePanel.inc"
#import "Measure.inc"
#import "Colors.inc"
#import "Router.inc"
#import "TypeBridge.inc"
- (void)execute:(NSString*)cmd{
 int previousHost=hostApp.processIdentifier;[self route:nil];
 if(!hostApp||previousHost!=hostApp.processIdentifier||hostApp.terminated){[self message:@"请确认目标软件已启动后再操作。"];return;}
 if(setupTask){[self message:@"正在核对配置，请稍候。"];return;}
 if(busy)return;
 boardRead=same(cmd,@"CDRBOX1:board:sheet")||same(cmd,@"CDRBOX1:board:read")||same(cmd,@"CDRBOX1:board:extra");
 BOOL lineOp=[cmd hasPrefix:@"CDRBOX1:trace:line:"];
 if(lineOp&&hostKind!=1){[self message:@"线段编辑请切换到 CorelDRAW。"];return;}
 readingLine=lineOp&&!([cmd containsString:@":normal:"]||[cmd containsString:@":divide:"]||[cmd containsString:@":extend:"]);
 readingAngle=[cmd hasPrefix:@"CDRBOX1:trace:angle:5:"];
 pickTicket++;picking=same(cmd,@"CDRBOX1:pick");mixPicking=picking&&mode>=8;readingEAN=same(cmd,@"CDRBOX1:eanread")||[cmd hasPrefix:@"CDRBOX1:eanphoto:"];if(same(cmd,@"CDRBOX1:eanread"))photoW=photoH=0;scanningEAN=same(cmd,@"CDRBOX1:eanscan");
 if([cmd hasPrefix:@"CDRBOX1:trace:align:"]&&hostKind!=1){[self message:@"请先切换至 CDR。"];return;}
 if(hostKind>=2){[self adobeCommand:cmd];return;}
 NSArray*apps=[NSRunningApplication runningApplicationsWithBundleIdentifier:cdrID];
 if(!apps.count){[self message:@"请先启动 CorelDRAW 并选中图形。"];return;}

 NSRunningApplication*cdr=hostApp;busy=YES;
 BOOL fresh=![[NSFileManager defaultManager] fileExistsAtPath:pathJS()];
 NSString*err=installedError(cmd);
 if(err||fresh){busy=NO;[self message:err?:@"已写入脚本。退出 CDR 后可在设置页一键配置。"];return;}
 NSString*k=choice();
 if(readyKey && !same(k,@"手动") && ![verifiedWorkspace isEqualToData:workspaceData()]){
   busy=NO;readyKey=NO;[self startSetup:@"probe"];
   [self message:@"工作区已变，正在重查快捷键。请稍后再点一次。"];return;
 }
 if(!readyKey)k=@"手动";
 if(same(k,@"手动")||!CGPreflightPostEventAccess()){
   busy=NO;if(boardRead)[self waitBoard:NSPasteboard.generalPasteboard.changeCount ticket:pickTicket tries:180];if(readingLine)[self waitLine:NSPasteboard.generalPasteboard.changeCount ticket:pickTicket tries:180];if(readingAngle)[self waitAngle:NSPasteboard.generalPasteboard.changeCount ticket:pickTicket tries:180];[self message:same(k,@"手动")?@"参数已写入，请在 CDR 手动运行。":@"已写入，未发键。设置页可打开系统设置。"];return;
 }
 if([NSWorkspace sharedWorkspace].frontmostApplication.processIdentifier!=cdr.processIdentifier)[cdr activateWithOptions:2];
 [self send:cdr.processIdentifier combo:k tries:30];
}
- (void)send:(int)pid combo:(NSString*)k tries:(int)n{
 if([NSWorkspace sharedWorkspace].frontmostApplication.processIdentifier!=pid){
   if(n>0){after(.025,^{[self send:pid combo:k tries:n-1];});return;}
   busy=NO;[self message:@"CDR 未回到前台，未发键。"];return;
 }
 if(boardRead||picking||readingAngle||readingLine)pickChange=[NSPasteboard generalPasteboard].changeCount;
 BOOL sent=shortcut(pid);
 [self message:sent?F(@"已发 %@，执行结果以画布为准。",k):@"未能发送快捷键。"];
 if(sent&&boardRead)[self waitBoard:pickChange ticket:pickTicket tries:75];
 if(sent&&readingLine)[self waitLine:pickChange ticket:pickTicket tries:45];
 if(sent&&readingAngle)[self waitAngle:pickChange ticket:pickTicket tries:45];
 if(sent&&picking)[self waitForInk:pickChange attempt:30 ticket:pickTicket];
 after(.2,^{self->busy=NO;});
}
@end
int main(int argc,const char**argv){
 @autoreleasepool{
   if(argc==2&&!strcmp(argv[1],"--verify-hosts")){
     detectCDR();printf("CDR key permission %d\n",CGPreflightPostEventAccess());NSArray*apps=[NSWorkspace sharedWorkspace].runningApplications;
     for(NSRunningApplication*p in apps){int k=designHost(p);if(!k)continue;
       NSString*reply=k==1?cdrYear:adobeRun(p,@"CDRBOX1:probe",@"");
       printf("%d %s %s\n",k,versionOf(p).UTF8String,reply.UTF8String);
     }return 0;
   }
   if(argc>1&&strcmp(argv[1],"--check")==0){
     if(!same(cmykCode(@"000000",0),@"C0M0Y0K100")||!same(cmykCode(@"FFFFFF",1),@"0/0/0/0")||!same(cmykCode(@"B84B8F",2),@"C0  M59  Y22  K28"))return 7;
     if(!shortcut(0)||!same(fromKey(25,(1<<20)|(1<<17)),@"3:9")||!same(fromKey(40,(1<<20)|(1<<19)|(1<<17)),@"7:k")||fromKey(0,0)||!sendShortcut(0,@"0:VK_F6")||!sendShortcut(0,@"15:k"))return 6;
     if(!same(hexClean(@" #ab06cd "),@"AB06CD")||hexClean(@"12Z456"))return 2;
     for(int m=0;m<4;m++)if(fallback(@"367BAC",m).count!=5)return 3;
     NSColorSpace*space=loadPress(profileFiles()[0])?:[NSColorSpace genericCMYKColorSpace];
     Ink4 example={0,51,29,25};
     CGFloat values[5]={0};
     [proofColor(space,example) getComponents:values];
     if(fabs(values[0])>1e-6||fabs(values[1]-.51)>1e-6||fabs(values[2]-.29)>1e-6||fabs(values[3]-.25)>1e-6||values[4]!=1)return 11;
     Ink4 parsed;
     if(!readInk(@"0/51/29/25",&parsed)||!same(bookCode(parsed,0),@"C0M51Y29K25")||!readInk(@"C0 M51 Y29 K25",&parsed)||!readInk(@"0，51，29，25",&parsed)||readInk(@"0/10/101/20",&parsed)||readInk(@"0/1/3",&parsed)||readInk(@"#BF5E88",&parsed))return 12;
     if(!sampledInk(C(@"C86191"),space,&parsed))return 13;
     if(argc>2&&!strcmp(argv[2],"--proof")){
       for(int i=0;i<profileFiles().count;i++){
         NSColorSpace*other=loadPress(profileFiles()[i]);if(!other)continue;
         printf("%s %s #%s\n",other.localizedName.UTF8String,bookCode(example,0).UTF8String,proofHex(other,example).UTF8String);
       }
     }
     for(int t=0;t<4;t++)for(int j=0;j<12;j++){
       const Recipe *recipe=&books[t][j];
       if(!recipe->name||![[NSString stringWithUTF8String:recipe->name] length])return 8;
       for(int i=0;i<5;i++){
         Ink4 v=recipe->inks[i];
         if(v.c<0||v.m<0||v.y<0||v.k<0||v.c>100||v.m>100||v.y>100||v.k>100)return 9;
         if(!readInk(bookCode(v,1),&parsed)||!same(bookCode(parsed,0),bookCode(v,0))||!hexClean(proofHex(space,v))||!bookCode(v,0).length)return 10;
         if(argc>2&&!strcmp(argv[2],"--palettes"))printf("%s%s",bookCode(v,0).UTF8String,i==4?"\n":":");
       }
     }
     if(![readJS(resource(@"Engine")) hasPrefix:@"// DRAWBAR 2."])return 5;
     puts("OK · ICC / CMYK sample / CMYK fields / local recommendations / 48 CMYK palettes / resources");return 0;
   }
   NSApplication *app=APP;[app setActivationPolicy:0];
   __attribute__((objc_precise_lifetime)) Controller *controller=[Controller new];app.delegate=controller;
   [app run];
 }
 return 0;
}
