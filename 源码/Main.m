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
static NSString *const cdrID=@"com.corel.coreldrawsuite.2025.coreldraw";
static NSString *root(void){return [@"~/Library/Application Support/Corel/CorelDRAW Graphics Suite 2025/Draw/Scripts" stringByExpandingTildeInPath];}
static NSData *workspaceData(void){
 return [NSData dataWithContentsOfFile:[@"~/Library/Application Support/Corel/CorelDRAW Graphics Suite 2025/Draw/Workspace/_default.cdws" stringByExpandingTildeInPath]];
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
   NSString *template=[current hasPrefix:@"// DRAWBAR 2.0.2"]?readJS(resource(@"Engine202")):[current hasPrefix:@"// DRAWBAR 2.4"]?readJS(resource(@"Engine24")):[current hasPrefix:@"// DRAWBAR 2.6"]?readJS(resource(@"Engine26")):[current hasPrefix:@"// DRAWBAR 2.7"]?readJS(resource(@"Engine27")):[current hasPrefix:@"// DRAWBAR 2.8"]?readJS(resource(@"Engine28")):[current hasPrefix:@"// DRAWBAR 2.9"]?readJS(resource(@"Engine29")):[current hasPrefix:@"// DRAWBAR 2.11"]?readJS(resource(@"Engine211")):[current hasPrefix:@"// DRAWBAR 2.12"]?readJS(resource(@"Engine212")):[current hasPrefix:@"// DRAWBAR 2.13"]?readJS(resource(@"Engine213")):[current hasPrefix:@"// DRAWBAR 2.14"]?readJS(resource(@"Engine214")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS\n"]?readJS(resource(@"Engine215")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · Outer"]?readJS(resource(@"Engine215Outer")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · External"]?readJS(resource(@"Engine215External")):[current hasPrefix:@"// DRAWBAR 2.15 · macOS · Triples"]?readJS(resource(@"Engine215Triples")):src;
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
 if(![cmd hasPrefix:@"CDRBOX1:"]||cmd.length>700)return @"指令长度错误。";
 for(NSUInteger i=0;i<cmd.length;i++){
   unichar u=[cmd characterAtIndex:i];if(!u||u>127||!strchr("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789:.",u))return @"无效指令。";
 }
 NSString *next=[src stringByReplacingOccurrencesOfString:@"__TOOL_REQUEST__" withString:cmd];
 if([current isEqualToString:next])return nil;
 if(![next writeToFile:dst atomically:YES encoding:4 error:NULL]||![readJS(dst) isEqualToString:next])return @"工具箱脚本写入失败。";
 return nil;
}
#import "Bridge.inc"
#import "Palette.inc"
static const CGFloat W=352,H=46;
static NSString *bg=@"25282D",*mint=@"84E1BF",*white=@"F3F6F7",*soft=@"B2BCC4",*cell=@"383D44";
static void tone(NSView*v,NSString*s,double corner){v.wantsLayer=YES;v.layer.backgroundColor=C(s).CGColor;v.layer.cornerRadius=corner;v.layer.masksToBounds=YES;}
@interface Bar:NSPanel @end
@implementation Bar
- (BOOL)canBecomeKeyWindow{return YES;}
- (BOOL)canBecomeMainWindow{return NO;}
@end
@interface Surface:NSView @end
@implementation Surface
- (BOOL)isFlipped{return YES;}
- (BOOL)acceptsFirstMouse:(NSEvent*)evt{return YES;}
- (void)mouseDown:(NSEvent*)event{[self.window performWindowDragWithEvent:event];}
@end
@interface Key:NSButton @end
@implementation Key
- (BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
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
 b.wantsLayer=YES;b.layer.cornerRadius=7;b.layer.masksToBounds=YES;
 [v addSubview:b];return b;
}
static void paintProof(NSButton*b,NSColor*color,NSString*title,double size){
 ProofKey*p=(ProofKey*)b;p.processColor=color;
 NSString*foreground=inkFor(Hex(color)?:@"000000");
 p.title=title;
 p.attributedTitle=[[NSAttributedString alloc]initWithString:title attributes:@{@"NSColor":C(foreground),@"NSFont":[NSFont systemFontOfSize:size weight:.30]}];
 p.needsDisplay=YES;
}
@interface Diagram:Surface
@property(strong) NSColor *ink;
@property NSInteger axes,decimal,kind;
@end
@implementation Diagram
- (void)drawRect:(NSRect)dirty{
 [C(@"3A4349") setFill];
 for(int j=6;j<112;j+=12)for(int i=6;i<320;i+=12)[[NSBezierPath bezierPathWithRoundedRect:RECT(i,j,1,1) xRadius:.5 yRadius:.5] fill];
 if(_kind==4||_kind==5){
   BOOL dia=_kind==5;
   NSBezierPath*b=[NSBezierPath bezierPathWithRoundedRect:(dia?RECT(98,21,76,76):RECT(62,30,112,65)) xRadius:dia?38:20 yRadius:dia?38:20];
   [C(@"384B48") setFill];[b fill];[C(@"94B3A9") setStroke];[b stroke];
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
 [C(@"384B48") setFill];[box fill];[C(@"94B3A9") setStroke];[box stroke];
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
 NSTextField*l=[NSTextField labelWithString:t];l.frame=r;l.textColor=C(col);l.font=[NSFont systemFontOfSize:size weight:weight];[v addSubview:l];return l;
}
static void paint(NSButton*b,NSString*title,NSString*back,NSString*text,double size){
 tone(b,back,7);b.title=title;b.attributedTitle=[[NSAttributedString alloc]initWithString:title attributes:@{@"NSColor":C(text),@"NSFont":[NSFont systemFontOfSize:size weight:.30]}];b.contentTintColor=C(text);
}
static NSButton* key(NSView*v,NSRect r,NSString*txt,NSString*symbol,id obj, SEL act,NSString*back,NSString*text){
 Key*b=[[Key alloc]initWithFrame:r];b.target=obj;b.action=act;b.bordered=NO;b.alignment=1;
 paint(b,txt,back,text,13);
 if(symbol){b.image=[NSImage imageWithSystemSymbolName:symbol accessibilityDescription:txt];b.imagePosition=txt.length?2:1;}
 [v addSubview:b];return b;
}
#import "EANLayout.inc"
#import "BarcodeView.inc"
#import "Vision.inc"
#import "PhotoBars.inc"
static NSTextField *entry(NSView*v,NSRect f,NSString*text,id obj,SEL action){
 NSView*wrap=[[NSView alloc]initWithFrame:f];tone(wrap,@"171B1F",7);[v addSubview:wrap];
 NSTextField*t=[((action==@selector(refreshBarcode:)||action==@selector(searchFont:))?[LiveNumber alloc]:[NSTextField alloc]) initWithFrame:RECT(5,(f.size.height-18)/2,f.size.width-10,19)];
 t.bezeled=NO;t.drawsBackground=NO;t.editable=YES;t.selectable=YES;t.font=[NSFont monospacedSystemFontOfSize:13 weight:.15];t.textColor=C(white);t.alignment=1;t.stringValue=text;t.target=obj;t.action=action;[wrap addSubview:t];return t;
}
static NSPopUpButton* popup(NSView*v,double x,double y,double w,NSArray*list,NSInteger def,id obj){
 NSPopUpButton*p=[[NSPopUpButton alloc]initWithFrame:RECT(x,y,w,28) pullsDown:NO];[p addItemsWithTitles:list];[p selectItemAtIndex:cap(def,0,list.count-1)];p.target=obj;p.action=@selector(settings:);[v addSubview:p];return p;
}
static void rule(NSView*v,CGFloat y){NSView*l=[[NSView alloc]initWithFrame:RECT(14,y,W-28,1)];tone(l,@"41474D",0);[v addSubview:l];}
#import "AppDrag.inc"
#if !__has_include(<Cocoa/Cocoa.h>)
@interface NSSlider:NSControl
@property double doubleValue,minValue,maxValue;
@property(getter=isContinuous) BOOL continuous;
@end
@interface NSPopUpButton(Audit)
- (void)removeAllItems;
@end
#endif
@interface Controller:NSObject<NSApplicationDelegate>{
 Surface*subMeasure,*subColor,*mixer;
 NSButton *measureGroup,*colorGroup,*groundTab,*destChip,*originChip,*resultChip,*commitMix,*mixBack,*pickRow,*mixReset;
 NSTextField *mixTitle,*mixInfo,*mixHint,*channels[4],*mixPrompt;
 NSSlider*sliders[4];NSPopUpButton*mixPalette;
 Ink4 groundInk,mixInk;
 BOOL chooseDestination,mixPicking,armed;
 Surface*auditPage;
 NSButton *auditTab,*chips[6],*lines[6],*mergeBtn,*replaceBtn,*selectBtn;
 NSPopUpButton *areaMenu,*filterMenu,*partMenu,*clientMenu;
 NSTextField *overview,*countsLabel,*auditPageNo,*targetInk,*clientName,*detailLabel,*emptyLabel;
 NSArray *auditRows,*visibleRows,*auditChoice,*clients;
 NSString *auditHash,*auditToken,*summaryText;
 NSInteger batchIndex,auditChange;
 Surface*barcodePage;NSButton *eanTab,*checkKey,*newEAN,*editEAN;
 BarcodeView*barcodePreview;NSTextField*numberBox,*sizesEAN[6],*barcodeNote,*frameHeight,*frameWidth;NSButton*lockEAN[8],*autoEAN[8],*centerKey;BOOL centerEAN;NSTextField*digitBox[4];unsigned eanLocks,eanAuto;double layoutEAN[9],originalEAN[9];int pendingSize,lastSize;NSString*layoutError;
 NSTextField*fontSearch;Surface*fontList;NSArray*fontFamilies;NSButton*fontMatches[6];
 BOOL scanningEAN;NSOperationQueue*visionQueue;
 NSPopUpButton*barcodeFont;NSString*correctEAN,*typeLayout;BOOL readingEAN,externalEAN;double photoW,photoH;NSInteger eanChange;
 Bar*panel,*dragPanel;Surface*rootView,*measureView,*colorView,*helpView;
 NSButton *toggle,*palTab,*radTab,*diaTab,*runBtn,*measureBtn,*pin,*seedKey,*inkKey,*schemeButtons[20],*choiceBtn,*libraries[5];
 NSTextField *inkEntry,*status,*gap,*seedEntry,*chosenLabel,*sourceLabels[4],*rowNames[4],*pageLabel,*heading,*access,*kindTitle,*scopeTitle,*axisTitle,*hint;
 NSPopUpButton *corner,*scope,*axis,*precision,*font;
 NSColorSpace*pressSpace;NSArray*pressFiles;NSPopUpButton*pressMenu;
 Ink4 plates[4][5],seedPlate,measurePlate;NSButton*inkSwatch[10];
 Diagram*diagram;
 NSInteger pickTicket,pickChange;BOOL picking;
 NSInteger mode,selectedRow,selectedIndex,library,pageFor[5];
 NSString *seed,*ink;NSArray *palettes[4];Surface *seedView,*pageView;

 NSButton *recordButton,*confirmButton,*modeButton;NSTextField*recordHint;
 id monitor;BOOL recording;NSString*candidateKey,*queuedKey,*applyingKey;
 NSData*verifiedWorkspace;NSTask*setupTask;BOOL readyKey;NSTextField*setupInfo;
 BOOL busy,stick,choosingInk,requestingColor;
 NSColorSampler *sampler;
}
- (void)setMainInk:(Ink4)value;
@end
@implementation Controller
- (void)applicationDidFinishLaunching:(NSNotification*)note{
 APP.appearance=[NSAppearance appearanceNamed:@"NSAppearanceNameDarkAqua"];
 NSMenu *menu=[NSMenu new];NSMenuItem*appItem=[NSMenuItem new];[menu addItem:appItem];NSMenu *am=[[NSMenu alloc]initWithTitle:@"绘图工具箱"];appItem.submenu=am;
 [am addItemWithTitle:@"显示工具栏" action:@selector(reveal:) keyEquivalent:@"0"].target=self;
 [am addItemWithTitle:@"重置工具栏位置" action:@selector(reset:) keyEquivalent:@"r"].target=self;
 [am addItemWithTitle:@"使用说明" action:@selector(help:) keyEquivalent:@"?"].target=self;
 [am addItemWithTitle:@"退出绘图工具箱" action:@selector(terminate:) keyEquivalent:@"q"];
 NSMenuItem*ed=[NSMenuItem new];[menu addItem:ed];ed.submenu=[[NSMenu alloc]initWithTitle:@"编辑"];
 [ed.submenu addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
 [ed.submenu addItemWithTitle:@"复制" action:@selector(copy:) keyEquivalent:@"c"];
 [ed.submenu addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
 [ed.submenu addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];APP.mainMenu=menu;
 if(![PREF objectForKey:@"migrated"]){
   NSDictionary*prior=[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v24"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v231"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v23"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar.v22"]?:[PREF persistentDomainForName:@"com.shiwenxi.drawbar"];
   NSArray*names=@[@"gap",@"dp",@"font",@"scope",@"axes",@"ink",@"seed"];
   for(int i=0;i<names.count;i++){NSString*k=names[i];if(prior[k])[PREF setObject:prior[k] forKey:k];}
   [PREF setObject:@"1" forKey:@"migrated"];
 }
 seed=hexClean([PREF stringForKey:@"seed"])?:@"367BAC";ink=hexClean([PREF stringForKey:@"ink"])?:@"18B9C6";
 panel=[[Bar alloc]initWithContentRect:RECT(0,0,W,H) styleMask:128 backing:2 defer:NO];
 panel.title=@"绘图工具箱";panel.floatingPanel=YES;panel.becomesKeyOnlyIfNeeded=YES;panel.hidesOnDeactivate=NO;panel.level=3;
 panel.collectionBehavior=1|16|64|256;panel.opaque=NO;panel.hasShadow=YES;panel.backgroundColor=[NSColor clearColor];[panel setReleasedWhenClosed:NO];
 rootView=[[Surface alloc]initWithFrame:RECT(0,0,W,H)];panel.contentView=rootView;tone(rootView,bg,12);rootView.layer.borderColor=C(@"50565D").CGColor;rootView.layer.borderWidth=1;
 NSTextField*handle=label(rootView,@"⠿",RECT(6,10,19,28),18,soft,.34);handle.toolTip=@"拖动这里调整工具栏位置";
 measureGroup=key(rootView,RECT(22,7,47,32),@"标注",nil,self,@selector(measureGroup:),cell,white);
 colorGroup=key(rootView,RECT(73,7,76,32),@"统计配色",nil,self,@selector(colorGroup:),cell,white);
 groundTab=key(rootView,RECT(199,7,61,32),@"画板底色",nil,self,@selector(ground:),cell,white);
 eanTab=key(rootView,RECT(153,7,42,32),@"条码",nil,self,@selector(barcodes:),cell,white);
 subMeasure=[[Surface alloc]initWithFrame:RECT(0,H,W,40)];[rootView addSubview:subMeasure];
 subColor=[[Surface alloc]initWithFrame:RECT(0,H,W,40)];[rootView addSubview:subColor];
 measureBtn=key(subMeasure,RECT(16,6,103,30),@"标尺",nil,self,@selector(metrics:),cell,white);
 radTab=key(subMeasure,RECT(124,6,103,30),@"R角",nil,self,@selector(radiusPage:),cell,white);
 diaTab=key(subMeasure,RECT(232,6,104,30),@"Φ直径",nil,self,@selector(diaPage:),cell,white);
 auditTab=key(subColor,RECT(16,6,157,30),@"统计",nil,self,@selector(auditToggle:),cell,white);
 palTab=key(subColor,RECT(179,6,157,30),@"配色",nil,self,@selector(colors:),cell,white);
 pin=key(rootView,RECT(263,7,27,32),@"",@"pin.fill",self,@selector(pin:),bg,mint);pin.toolTip=@"切换悬浮置顶";[pin setAccessibilityLabel:pin.toolTip];
 NSButton*info=key(rootView,RECT(291,7,27,32),@"",@"questionmark.circle",self,@selector(help:),bg,soft);info.toolTip=@"帮助与权限";[info setAccessibilityLabel:info.toolTip];
 toggle=key(rootView,RECT(319,7,28,32),@"",@"chevron.down",self,@selector(toggle:),bg,white);[toggle setAccessibilityLabel:@"收起或展开"];
 stick=YES;rule(rootView,H);
 measureView=[[Surface alloc]initWithFrame:RECT(0,H+40,W,401)];[rootView addSubview:measureView];
 colorView=[[Surface alloc]initWithFrame:RECT(0,H+40,W,567)];[rootView addSubview:colorView];
 barcodePage=[[Surface alloc]initWithFrame:RECT(0,H,W,645)];[rootView addSubview:barcodePage];
 helpView=[[Surface alloc]initWithFrame:RECT(0,H,W,456)];[rootView addSubview:helpView];
 seedPlate=storedPlate(@"seedCMYK",seed);measurePlate=storedPlate(@"measureCMYK",ink);
 // The installer commits its record before returning to the UI.
 NSString*record=readJS([@"~/Library/Application Support/绘图工具箱/Backups/Setup/active" stringByExpandingTildeInPath]);
 NSArray*fields=[record componentsSeparatedByString:@" "];
 if(fields.count==5&&parseKey(fields[4],NULL,NULL)){
   [PREF setObject:fields[4] forKey:@"shortcutSpec"];
   if(!same(choice(),@"手动"))[PREF setObject:keyName(fields[4]) forKey:@"trigger"];
 }
 [self buildColor];[self buildMeasure];[self buildHelp];[self buildBarcode];[self buildAudit];[self buildMixer];
 status=label(rootView,@"",RECT(13,0,W-24,20),11,soft,.1);
 [self reset:nil];if([PREF objectForKey:@"barX"]){[self place:[PREF doubleForKey:@"barX"] top:[PREF doubleForKey:@"barTop"] height:H];}
 [self display:[[NSFileManager defaultManager]fileExistsAtPath:pathJS()]?0:3];[panel orderFrontRegardless];
 [self startSetup:@"probe"];
 [NSTimer scheduledTimerWithTimeInterval:1 repeats:YES block:^(NSTimer*t){
   [self checkQueue];if(self->mode==3)[self refreshKey];
 }];

}
- (void)place:(double)x top:(double)y height:(double)height{
 NSScreen*screen=[NSScreen mainScreen];NSArray*a=[NSScreen screens];
 for(int i=0;i<a.count;i++){NSScreen*test=a[i];NSRect f=test.frame;if(x+W/2>=f.origin.x&&x+W/2<f.origin.x+f.size.width&&y-22>f.origin.y&&y-22<=f.origin.y+f.size.height){screen=test;break;}}
 NSRect f=screen.visibleFrame;
 x=cap(x,f.origin.x+3,f.origin.x+f.size.width-W-3);y=cap(y,f.origin.y+height+2,f.origin.y+f.size.height-3);
 [panel setFrame:RECT(x,y-height,W,height) display:YES];
}
- (void)reset:(id)sender{NSRect f=[NSScreen mainScreen].visibleFrame;
 [self place:f.origin.x+f.size.width-W-(f.size.width>=1600?378:40) top:f.origin.y+f.size.height-69 height:panel.frame.size.height];}
- (void)applicationWillTerminate:(NSNotification*)n{[PREF setDouble:panel.frame.origin.x forKey:@"barX"];[PREF setDouble:panel.frame.origin.y+panel.frame.size.height forKey:@"barTop"];}
- (void)display:(NSInteger)n{
 if(recording&&n!=3)[self cancelRecording];
 if(mode==6&&n!=6){[self hideFontList];pickTicket++;readingEAN=scanningEAN=NO;}
 if(mode!=n&&(mode==7||mode>=8)){pickTicket++;mixPicking=NO;armed=NO;}
 BOOL m=n==1||n==4||n==5,c=n==2||n==7||n==8;
 subMeasure.hidden=!m;subColor.hidden=!c;mixer.hidden=n!=8&&n!=9;
 if(n!=7)chooseDestination=NO;
 paint(measureGroup,@"标注",m?mint:cell,m?@"102D25":white,13);
 paint(colorGroup,@"统计配色",c?mint:cell,c?@"102D25":white,13);
 paint(groundTab,@"画板底色",n==9?mint:cell,n==9?@"102D25":white,12);
 if(n>=8)mixer.frame=RECT(0,n==8?H+40:H,W,436);
 mode=n;auditPage.hidden=n!=7;barcodePage.hidden=n!=6;measureView.hidden=n!=1&&n!=4&&n!=5;colorView.hidden=n!=2;helpView.hidden=n!=3;status.hidden=n==0;
 CGFloat height=m?512:n==2?670:n==7?674:n==8?546:n==9?506:n==6?714:n==3?519:H;
 toggle.image=[NSImage imageWithSystemSymbolName:n?@"chevron.up":@"chevron.down" accessibilityDescription:@"折叠"];
 paint(measureBtn,@"标尺",n==1?mint:cell,n==1?@"102D25":white,13);
 paint(radTab,@"R角",n==4?mint:cell,n==4?@"102D25":white,13);
 paint(diaTab,@"Φ直径",n==5?mint:cell,n==5?@"102D25":white,13);
 paint(palTab,@"配色",n==2?mint:cell,n==2?@"102D25":white,13);
 paint(auditTab,@"统计",(n==7||n==8)?mint:cell,(n==7||n==8)?@"102D25":white,13);
 paint(eanTab,@"条码",n==6?mint:cell,n==6?@"102D25":white,13);
 diagram.kind=n;diagram.needsDisplay=YES;
 kindTitle.stringValue=n==4?@"圆角与半径":n==5?@"正圆直径":@"标尺设置";
 scope.hidden=axis.hidden=axisTitle.hidden=n!=1;corner.hidden=n!=4;
 scopeTitle.hidden=n==5;scopeTitle.stringValue=n==4?@"矩形角位":@"范围";
 hint.hidden=n!=4&&n!=5;
 hint.frame=n==4?RECT(181,191,160,23):RECT(16,180,320,28);
 hint.stringValue=n==4?@"支持转曲圆角和正圆":@"选择正圆或转曲正圆，逐个标注直径";
 paint(runBtn,n==4?@"标注 R 角 / 半径":n==5?@"标注 Φ 直径":@"标注宽高",mint,@"102D25",14);
 [self refreshKey];
 NSRect f=panel.frame;[self place:f.origin.x top:f.origin.y+f.size.height height:height];
 status.frame=RECT(15,height-24,W-30,18);status.stringValue=n==2?@"CMYK 百分比 · 填充和插入色卡均使用四色":n==3?@"请在脚本检查器中选中「绘图工具箱」。":@"选中图形后点标注，颜色和字号在三个页面共用。";
 if(n>=8)[self prepareMix];
 if(n==7){[self renderAudit];[self message:@"统计使用次数 · RGB、专色显示 CMYK 换算值"]; }
 if(n==6)[self refreshBarcode:nil];
}
- (void)message:(NSString*)s{if(!mode)[self display:1];status.stringValue=s;status.toolTip=s;}
- (void)pin:(id)s{stick=!stick;panel.level=stick?3:0;pin.image=[NSImage imageWithSystemSymbolName:stick?@"pin.fill":@"pin" accessibilityDescription:@"置顶"];pin.contentTintColor=C(stick?mint:soft);}
- (void)toggle:(id)s{[self display:mode?0:1];}
- (void)measureGroup:(id)s{[self display:subMeasure.hidden?1:0];}
- (void)colorGroup:(id)s{[self display:subColor.hidden?7:0];}
- (void)ground:(id)s{[self display:mode==9?0:9];}
- (void)metrics:(id)s{[self display:mode==1?0:1];}
- (void)radiusPage:(id)s{[self display:mode==4?0:4];}
- (void)diaPage:(id)s{[self display:mode==5?0:5];}
- (void)barcodes:(id)s{[self display:mode==6?0:6];}
- (void)colors:(id)s{[self display:mode==2?0:2];}
- (void)help:(id)s{[self display:mode==3?0:3];}
- (void)reveal:(id)s{[panel orderFrontRegardless];}
- (BOOL)applicationShouldHandleReopen:(NSApplication*)app hasVisibleWindows:(BOOL)flag{[self reveal:nil];return YES;}
#import "Recorder.inc"
#import "Setup.inc"
- (void)buildHelp{
 Surface*v=helpView;
 label(v,@"绘图工具箱",RECT(16,14,200,26),17,white,.4);label(v,@"3.0.7 / Mac",RECT(238,18,102,20),12,soft,.16);
 access=label(v,@"",RECT(16,50,320,22),13,mint,.35);
 recordHint=label(v,@"",RECT(16,73,323,21),11,soft,.1);
 recordButton=key(v,RECT(16,98,224,34),@"",nil,self,@selector(beginRecording:),cell,white);
 [recordButton setAccessibilityLabel:@"录入脚本快捷键"];
 confirmButton=key(v,RECT(248,98,88,34),@"确定",nil,self,@selector(confirmRecording:),mint,@"102D25");
 modeButton=key(v,RECT(16,141,320,32),@"",nil,self,@selector(toggleKey:),cell,white);
 [self refreshRecorder];
 key(v,RECT(16,183,200,32),@"打开 macOS 辅助功能设置",nil,self,@selector(permissions:),mint,@"102D25");
 key(v,RECT(223,183,113,32),@"定位本应用",nil,self,@selector(locateApp:),cell,white);
 label(v,@"将弹窗中的图标拖入辅助功能列表，再开启权限。",RECT(16,217,324,21),12,mint,.14);
 label(v,@"手动模式只写入参数。发键不会打开检查器。",RECT(16,238,324,21),12,soft,.14);
 label(v,@"安装与维护  ·  CorelDRAW 2025",RECT(16,269,320,22),13,white,.35);
 key(v,RECT(16,295,320,33),@"一键安装与配置",nil,self,@selector(installTools:),mint,@"102D25");
 key(v,RECT(16,335,157,31),@"修复安装",nil,self,@selector(repairTools:),cell,white);
 key(v,RECT(180,335,156,31),@"恢复原配置",nil,self,@selector(restoreTools:),cell,white);
 setupInfo=label(v,@"请先退出 CDR，安装前会自动备份。",RECT(16,373,323,22),11,mint,.1);
 key(v,RECT(16,406,157,33),@"重置位置",nil,self,@selector(reset:),cell,white);
 key(v,RECT(180,406,156,33),@"退出工具箱",nil,APP,@selector(terminate:),cell,white);
}
- (void)refreshKey{
 if(access)access.stringValue=F(@"%@  ·  %@",readyKey?choice():@"手动",!readyKey||same(choice(),@"手动")?@"只写参数":CGPreflightPostEventAccess()?@"允许发键":@"未授权，仅写参数");
}
- (void)toggleKey:(id)s{
 if(!readyKey){[self message:@"请先设置快捷键，或点击一键安装与配置。"];return;}
 NSString*k=choice();
 [PREF setObject:(same(k,@"手动")?keyName(savedKey()):@"手动") forKey:@"trigger"];
 [self refreshKey];
}
- (void)showDragPanel{
 if(!dragPanel){
   dragPanel=[[Bar alloc]initWithContentRect:RECT(0,0,284,108) styleMask:128 backing:2 defer:NO];
   dragPanel.title=@"绘图工具箱";dragPanel.level=4;dragPanel.floatingPanel=YES;
   dragPanel.hidesOnDeactivate=NO;dragPanel.collectionBehavior=panel.collectionBehavior;
   dragPanel.opaque=NO;dragPanel.backgroundColor=[NSColor clearColor];dragPanel.hasShadow=YES;
   Surface*v=[[Surface alloc]initWithFrame:RECT(0,0,284,108)];dragPanel.contentView=v;
   tone(v,bg,12);v.layer.borderColor=C(@"50565D").CGColor;v.layer.borderWidth=1;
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
#import "Measure.inc"
#import "Colors.inc"
- (void)execute:(NSString*)cmd{
 if(setupTask){[self message:@"正在核对配置，请稍候。"];return;}
 if(busy)return;
 pickTicket++;picking=same(cmd,@"CDRBOX1:pick");mixPicking=picking&&mode>=8;readingEAN=same(cmd,@"CDRBOX1:eanread")||[cmd hasPrefix:@"CDRBOX1:eanphoto:"];if(same(cmd,@"CDRBOX1:eanread"))photoW=photoH=0;scanningEAN=same(cmd,@"CDRBOX1:eanscan");
 NSArray*apps=[NSRunningApplication runningApplicationsWithBundleIdentifier:cdrID];
 if(!apps.count){[self message:@"请先启动 CorelDRAW 2025 并选中图形。"];return;}

 NSRunningApplication*cdr=apps[0];busy=YES;
 BOOL fresh=![[NSFileManager defaultManager] fileExistsAtPath:pathJS()];
 NSString*err=installedError(cmd);
 if(err||fresh){busy=NO;[self message:err?:@"已写入脚本。退出 CDR 后可在问号页一键配置。"];return;}
 NSString*k=choice();
 if(readyKey && !same(k,@"手动") && ![verifiedWorkspace isEqualToData:workspaceData()]){
   busy=NO;readyKey=NO;[self startSetup:@"probe"];
   [self message:@"工作区已变，正在重查快捷键。请稍后再点一次。"];return;
 }
 if(!readyKey)k=@"手动";
 if(same(k,@"手动")||!CGPreflightPostEventAccess()){
   busy=NO;[self message:same(k,@"手动")?@"参数已写入，请在 CDR 手动运行。":@"已写入，未发键。问号页可打开系统设置。"];return;
 }
 if([NSWorkspace sharedWorkspace].frontmostApplication.processIdentifier!=cdr.processIdentifier)[cdr activateWithOptions:2];
 [self send:cdr.processIdentifier combo:k tries:30];
}
- (void)send:(int)pid combo:(NSString*)k tries:(int)n{
 if([NSWorkspace sharedWorkspace].frontmostApplication.processIdentifier!=pid){
   if(n>0){after(.025,^{[self send:pid combo:k tries:n-1];});return;}
   busy=NO;[self message:@"CDR 未回到前台，未发键。"];return;
 }
 if(picking)pickChange=[NSPasteboard generalPasteboard].changeCount;
 BOOL sent=shortcut(pid);
 [self message:sent?F(@"已发 %@，执行结果以画布为准。",k):@"未能发送快捷键。"];
 if(sent&&picking)[self waitForInk:pickChange attempt:30 ticket:pickTicket];
 after(.2,^{self->busy=NO;});
}
@end
int main(int argc,const char**argv){
 @autoreleasepool{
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
