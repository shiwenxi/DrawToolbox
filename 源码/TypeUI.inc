#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#import "Official.inc"
#import "Maoken.inc"
#import "MKFiles.inc"
#import "TypeMatch.inc"

@interface FontInput:NSImageView
@property(copy) void(^accept)(NSImage*);
@end
@implementation FontInput
-(NSDragOperation)draggingEntered:(id<NSDraggingInfo>)d{return NSDragOperationCopy;}
-(BOOL)performDragOperation:(id<NSDraggingInfo>)d{
 NSImage*i=[[NSImage alloc]initWithPasteboard:d.draggingPasteboard];
 if(!i){NSURL*u=[NSURL URLFromPasteboard:d.draggingPasteboard];if(u.isFileURL)i=[[NSImage alloc]initWithContentsOfURL:u];}
 if(i)_accept(i);return i!=nil;
}
@end
#import "CategoryBar.inc"
@interface TypeFinder:NSObject<NSTextFieldDelegate>{
 @public Surface*page;NSWindow*window;FontInput*sample;NSTextField*test,*search,*message,*counter,*caption;
 CGFloat extraWidth,tall,rowH,sampleGrowth;NSArray*originalFrames;NSSegmentedControl*mode;Surface*language;NSInteger fontScope;NSArray*maoken;NSArray*installed,*catalog,*hits,*shown;NSMutableArray*stars;
 NSButton*showInstalled;NSView*results;NSScrollView*scroll;NSPanel*tagPanel;Surface*tagList,*tagBar;TagScroller*tagScroll;NSButton*moreTag;NSMutableArray*tagNames;NSMutableSet*pinned;NSString*activeTag;BOOL drawing;NSInteger current,generation;NSButton*lookup,*offline;
 NSArray *localList,*webList,*remote,*ranked;NSInteger taskID,uploadID;BOOL ranking;NSTextField*scopeNote;NSString*webError;
 NSArray*mkExtra;MKRenderer*mk;MKDownloads*mkDownload;NSMutableSet*trials;NSPanel*zoomFont;OfficialPreview*official;NSButton*autoKey;BOOL autoOnline;NSButton*expandKey;NSArray*jobs;NSCache*loaded;NSURLSession*fontSession;NSMutableDictionary*seenFonts;NSData*imageData;NSString*knownFace;NSURLSessionDataTask*pending;
}
@property(copy)int(^targetPID)(void);
@property(copy)BOOL(^forCorel)(void);
@property(copy)void(^applyTarget)(NSString*);
@property(copy)void(^readTarget)(void);
-(void)openIn:(NSView*)container panel:(NSWindow*)panel;
-(void)receive:(NSImage*)im face:(NSString*)face;
-(void)note:(NSString*)text;
@end
@implementation TypeFinder
#import "CategoryActions.inc"
-(void)note:(NSString*)s{message.stringValue=s?:@"";message.toolTip=s;}
-(void)openIn:(NSView*)container panel:(NSWindow*)panel{
 if(page){installed=fontRows();[self refreshRows];return;}
 if(!window){
  mk=[MKRenderer new];trials=[NSMutableSet set];rowH=78;stars=[[PREF arrayForKey:@"favorites41"]mutableCopy]?:[NSMutableArray array];loaded=[NSCache new];loaded.countLimit=6;loaded.totalCostLimit=32*1024*1024;seenFonts=[NSMutableDictionary dictionary];
  NSURLSessionConfiguration*cfg=NSURLSessionConfiguration.ephemeralSessionConfiguration;cfg.URLCache=nil;cfg.HTTPMaximumConnectionsPerHost=2;
  fontSession=[NSURLSession sessionWithConfiguration:cfg];
  NSDictionary*db=[NSJSONSerialization JSONObjectWithData:[NSData dataWithContentsOfFile:[[NSBundle mainBundle]pathForResource:@"FreeFonts" ofType:@"json"]] options:0 error:nil];
  catalog=freeRows(db);
  mkExtra=freeRows(@{@"fonts":[db[@"mkFiles"] allValues]?:@[]});
  NSMutableSet*direct=[NSMutableSet set];
  for(NSDictionary*r in [catalog arrayByAddingObjectsFromArray:mkExtra])if([r[@"alias"] length])[direct addObject:r[@"alias"]];
  NSMutableArray*directory=[NSMutableArray array];
  NSDictionary*styleNames=@{@"书法":@"书法体",@"手写":@"手写体",@"创意":@"创意体",@"像素":@"像素体",@"其它":@"其他"};
  for(NSArray*f in db[@"maoken"]){
   [directory addObject:@{@"name":f[0],@"article":f[1],@"mkPS":f[2],@"author":f[3],@"style":f[4],@"license":f[5],@"category":styleNames[f[4]]?:f[4],@"native":@([direct containsObject:f[0]]),@"index":faceKey(F(@"%@ %@ %@ %@ %@",f[0],f[2],f[3],f[4],f[5]))}];
  }
  maoken=directory;
  window=panel;NSView*v=page=[[Surface alloc]initWithFrame:RECT(0,H,W,620)];[container addSubview:v];
  key(v,RECT(16,3,98,31),@"读取选区",nil,self,@selector(grab:),mint,@"FFFFFF");
  key(v,RECT(119,3,87,31),@"粘贴 ⌘V",nil,self,@selector(pastePic:),cell,white);
  key(v,RECT(211,3,65,31),@"打开",nil,self,@selector(file:),cell,white);
  key(v,RECT(281,3,55,31),@"清空",nil,self,@selector(clear:),cell,white);
  sample=[[FontInput alloc]initWithFrame:RECT(16,43,320,87)];sample.imageScaling=NSImageScaleProportionallyUpOrDown;tone(sample,@"F9FAF9",9);[v addSubview:sample];
  [sample registerForDraggedTypes:@[NSPasteboardTypeFileURL,NSPasteboardTypePNG,NSPasteboardTypeTIFF,NSPasteboardTypePDF]];
  caption=label(v,@"拖入一张单行文字图片",RECT(84,76,227,24),15,@"647682",.2);
  __weak TypeFinder*w=self;sample.accept=^(NSImage*i){[w receive:i face:nil];};
  test=entry(v,RECT(16,138,320,30),@"包装设计 Aa 123",self,@selector(draw));test.placeholderString=@"图中文字，可校正或试排";test.delegate=self;
  offline=key(v,RECT(16,175,70,32),@"离线比对",nil,self,@selector(local:),cell,white);
  expandKey=key(v,RECT(90,175,70,32),@"扩展比对",nil,self,@selector(expandFonts:),cell,white);
  paint(offline,@"离线比对",cell,white,12);paint(expandKey,@"扩展比对",cell,white,12);
  expandKey.toolTip=@"临时加载最多 6 款开源字体（约 32 MB 以内），按原文比较，不上传图片、不安装。";
  autoOnline=![PREF boolForKey:@"offlineOnly418"];
  lookup=key(v,RECT(248+extraWidth,175,88,32),@"上传并识别",nil,self,@selector(online:),mint,@"FFFFFF");
  autoKey=key(v,RECT(164,175,80,32),@"",nil,self,@selector(switchOnline:),cell,white);
  scopeNote=label(v,@"",RECT(17,212,319,19),10,soft,.1);
  [self updateAuto];
  mode=[NSSegmentedControl segmentedControlWithLabels:@[@"免费字体",@"收藏"] trackingMode:NSSegmentSwitchTrackingSelectOne target:self action:@selector(change:)];
  mode.frame=RECT(13,233,326,28);mode.selectedSegment=0;[v addSubview:mode];
  search=entry(v,RECT(16,267,320,28),@"",self,@selector(filter));search.placeholderString=@"搜索字体名或字重";search.delegate=self;
  language=[[Surface alloc]initWithFrame:RECT(16,265,320,27)];[v addSubview:language];
  fontScope=MAX(0,MIN(3,[PREF integerForKey:@"fontScope456"]));
  NSArray*titles=@[@"全部语言",@"中文",@"非中文",@"猫啃网"];
  for(NSInteger i=0;i<4;i++){
   NSButton*b=key(language,RECT(i*81,0,77,27),titles[i],nil,self,@selector(languageChanged:),cell,white);
   b.tag=i;b.toolTip=i==3?@"浏览猫啃网目录，查看字体详情与授权":@"中文包含简体、繁体和香港字型。请预览确认具体文字。";
  }
  [self buildCategories];tagBar.frame=RECT(16,296,320,29);
  scroll=[[NSScrollView alloc]initWithFrame:RECT(16,303,320,264)];scroll.hasVerticalScroller=YES;scroll.scrollerStyle=NSScrollerStyleOverlay;scroll.drawsBackground=NO;scroll.verticalLineScroll=34;
  results=[[Surface alloc]initWithFrame:RECT(0,0,320,264)];scroll.documentView=results;[v addSubview:scroll];
  scroll.contentView.postsBoundsChangedNotifications=YES;[NSNotificationCenter.defaultCenter addObserver:self selector:@selector(scrolled:) name:NSViewBoundsDidChangeNotification object:scroll.contentView];
  counter=label(v,@"",RECT(18,568,180,16),11,soft,.15);
  showInstalled=key(v,RECT(217,566,119,20),@"显示已安装",nil,self,@selector(toggleInstalled:),cell,white);
  showInstalled.toolTip=@"开启时同时显示本机已有的字体，关闭时只看未安装的字体。";
  message=label(v,@"",RECT(16,587,320,32),11,mint,.15);message.maximumNumberOfLines=2;message.lineBreakMode=NSLineBreakByWordWrapping;
 }
 NSMutableArray*frames=[NSMutableArray array];
 for(NSView*v in page.subviews)[frames addObject:[NSValue valueWithRect:v.frame]];
 originalFrames=frames;
 installed=fontRows();[self filter];[self note:@"自动联网会将选区或导入的样图发至 YuzuMarker，保密稿件请先关闭。"];

}
-(void)layoutWidth:(CGFloat)x height:(CGFloat)y{
 x=floor(x);y=floor(y);
 if(x==extraWidth&&y==tall)return;
 CGFloat position=scroll.contentView.bounds.origin.y/rowH;
 extraWidth=x;tall=y;sampleGrowth=MIN(100,floor(y*.22));rowH=78+MIN(34,floor(extraWidth/7));
 page.frame=RECT(0,H,W+x,620+y);
 for(NSUInteger i=0;i<MIN(originalFrames.count,page.subviews.count);i++){
  NSView*v=page.subviews[i];NSRect r=[originalFrames[i]rectValue];
  if(v==scroll||v==search.superview)continue;
  if(v==counter||v==showInstalled||v==message)r.origin.y+=y;
  if(v==showInstalled)r.origin.x+=x;
  else if(v==mode||v==sample||v==test.superview||v==message||v==scopeNote||v==language||v==tagBar)r.size.width+=x;
  else if(v==caption)r.origin.x+=x/2;
  else if(v!=counter){
   r.origin.x+=(r.origin.x-16)*x/320;
   r.size.width+=r.size.width*x/320;
  }
  if(v==sample)r.size.height+=sampleGrowth;
  else if(v==caption)r.origin.y+=sampleGrowth/2;
  else if(v!=counter&&v!=showInstalled&&v!=message&&r.origin.y>=130)r.origin.y+=sampleGrowth;
  v.frame=r;
 }
 test.frame=RECT(5,6,310+x,18);
 for(NSButton*b in language.subviews)b.frame=RECT(b.tag*(81+x/4),0,77+x/4,27);
 tagScroll.frame=RECT(0,0,266+x,29);moreTag.frame=RECT(269+x,0,51,27);
 [self drawTags];
 [self refreshRows];
 [scroll.contentView scrollToPoint:NSMakePoint(0,MIN(position*rowH,MAX(0,results.frame.size.height-scroll.contentView.bounds.size.height)))];
 [scroll reflectScrolledClipView:scroll.contentView];[self draw];
}
-(void)controlTextDidChange:(NSNotification*)n{if(n.object==search)[self filter];else {
 [self draw];[NSObject cancelPreviousPerformRequestsWithTarget:self selector:@selector(recalculate) object:nil];
 if(imageData){taskID++;ranking=NO;[self performSelector:@selector(recalculate) withObject:nil afterDelay:.45];}
 }}
-(void)change:(id)s{
 search.stringValue=@"";[self filter];
 if(!imageData){[self note:mode.selectedSegment?@"已收藏的字体":fontScope==3?@"猫啃网 · 点预览试排，下载前请查看授权。":@"可按语言和风格筛选字体。"];return;}
 [self note:mode.selectedSegment?@"联网候选来自 YuzuMarker，点试排查看官网字样。":@"本机按字形相似度排序，扩展比对的字型会单独标记。"];
}
-(void)languageChanged:(id)sender{
 BOOL wasDirectory=fontScope==3;
 if(sender)fontScope=[sender tag];
 if(wasDirectory!=(fontScope==3)){[trials removeAllObjects];[self loadCategorySet];[self drawTags];}
 [PREF setInteger:fontScope forKey:@"fontScope456"];[self filter];
 [self note:fontScope==3?@"猫啃网 · 点预览试排，下载前请查看授权。":fontScope==1?@"包含简体、繁体和香港字型。请预览确认所需文字是否齐全。":@"可继续按风格、字体名和字重筛选。"];
}
-(NSDictionary*)mkLocal:(NSDictionary*)r{
 NSString*remembered=[PREF stringForKey:F(@"mkPostScript.%@",r[@"article"])];
 NSDictionary*local=remembered.length?installedFace(installed,remembered):nil;
 if(!local)local=installedFace(installed,r[@"name"]);
 if(!local&&[r[@"mkPS"] length]>1)local=installedFace(installed,r[@"mkPS"]);
 if(!local){NSDictionary*c=[self mkDirect:r];if(c)local=[self localFor:c];}
 return local;
}
-(NSDictionary*)mkDirect:(NSDictionary*)r{
 if(![r[@"native"]boolValue])return nil;
 NSDictionary*first=nil;
 for(NSDictionary*c in catalog)if([c[@"alias"]isEqual:r[@"name"]]){
  if(!first)first=c;
  if([[c[@"file"]stringByDeletingPathExtension]hasSuffix:@"Regular"])return c;
 }
 if(!first)for(NSDictionary*c in mkExtra)if([c[@"alias"]isEqual:r[@"name"]])return c;
 return first;
}
-(void)mkSite:(NSDictionary*)row download:(BOOL)d{
 if(!mkDownload)mkDownload=[MKDownloads new];
 [mkDownload open:row download:d apply:nil];
}
-(void)article:(NSButton*)b{[self mkSite:shown[b.tag] download:NO];}
-(void)downloadMK:(NSButton*)b{
 [self mkSite:shown[b.tag] download:YES];
}
-(void)applyMK:(NSButton*)b{
 installed=fontRows();
 NSDictionary*r=shown[b.tag],*l=[self mkLocal:r],*c=[self mkDirect:r];
 if(!l&&c)l=[self localFor:c];
 if(l){[self draw];if(_applyTarget)_applyTarget(l[@"ps"]);return;}

 [self mkApplySite:r];
}
-(void)mkApplySite:(NSDictionary*)r{
 int pid=_targetPID?_targetPID():0;NSInteger ticket=generation;
 if(!pid){[self note:@"先在设计软件选中文字，再点应用。"];return;}
 if(!mkDownload)mkDownload=[MKDownloads new];
 __weak TypeFinder*weak=self;
 [mkDownload open:r download:YES apply:^(NSURL*u){
  TypeFinder*owner=weak;if(!owner)return;
  NSInteger serial=owner->mkDownload->visit;
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
   NSArray*files=mkFontFiles(u);
   dispatch_async(dispatch_get_main_queue(),^{
    TypeFinder*t=weak;if(!t||serial!=t->mkDownload->visit||!t->mkDownload.onFile)return;
    [t chooseMK:files row:r target:pid ticket:ticket];
   });
  });
 }];
}
-(void)chooseMK:(NSArray*)files row:(NSDictionary*)r target:(int)pid ticket:(NSInteger)ticket{
 NSMutableArray*faces=[NSMutableArray array],*data=[NSMutableArray array];
 for(NSData*d in files){NSFont*f=mkFontFace(d);if(f){[faces addObject:f];[data addObject:d];}}
 if(!faces.count){[self note:@"文件已下载，未找到可用 TTF 或 OTF。"];mkDownload->feedback.stringValue=@"请点查看文件检查压缩包，支持未加密 ZIP、TTF 和 OTF。";return;}
 BOOL fromShare=mkDownload->lastFile&&mkDownload->lastFile==mkDownload.completedFont;
 mkDownload.onFile=nil;[mkDownload->sheet orderOut:nil];
 void(^apply)(NSInteger)=^(NSInteger i){
  if(i<0||i>=faces.count)return;
  if(!self->_targetPID||pid!=self->_targetPID()||ticket!=self->generation||self->page.hidden){[self note:@"已下载，目标已切换，未安装。"];return;}
  NSFont*f=faces[i];NSData*d=data[i];
  NSString*file=F(@"Maoken-%@-%@.%@",r[@"article"],[[f.fontName componentsSeparatedByCharactersInSet:NSCharacterSet.alphanumericCharacterSet.invertedSet] componentsJoinedByString:@"-"],memcmp(d.bytes,"OTTO",4)?@"ttf":@"otf");
  BOOL matched=NO;
  for(NSString*key in @[r[@"name"],r[@"mkPS"]?:@""]){
   NSString*k=faceKey(key);if(k.length<2)continue;
   for(NSString*n in @[f.fontName,f.familyName?:@"",typeFamily(f)?:@"",f.displayName?:@""])
    if([faceKey(n) isEqual:k]||[faceKey(n) isEqual:[k stringByAppendingString:@"regular"]])matched=YES;
  }
  [self installAndApply:d font:f row:@{@"file":file,@"article":r[@"article"],@"autoInstall":@(fromShare&&matched),@"name":F(@"%@ · %@",r[@"name"],f.displayName?:f.fontName)}];
 };
 if(faces.count==1){apply(0);return;}
 NSInteger regular=-1;
 for(NSInteger i=0;i<faces.count;i++)if([faceKey([faces[i] fontName]) hasSuffix:@"regular"]){if(regular>=0){regular=-1;break;}regular=i;}
 if(regular>=0&&fromShare){apply(regular);return;}
 NSAlert*a=[NSAlert new];a.messageText=@"请选择要安装并应用的字重";
 NSPopUpButton*b=[[PanelPopup alloc]initWithFrame:RECT(0,0,300,28) pullsDown:NO];
 for(NSFont*f in faces)[b addItemWithTitle:F(@"%ld · %@",(long)b.numberOfItems+1,f.displayName?:f.fontName)];
 a.accessoryView=b;[a addButtonWithTitle:@"继续"];[a addButtonWithTitle:@"取消"];
 [a beginSheetModalForWindow:window completionHandler:^(NSModalResponse x){if(x==NSAlertFirstButtonReturn)apply(b.indexOfSelectedItem);}];
}
-(void)tryMK:(NSButton*)b{
 NSDictionary*r=shown[b.tag];
 MKSample*view=nil;
 for(NSView*v in b.superview.subviews)if([v isKindOfClass:MKSample.class]){view=(MKSample*)v;break;}
 if(view.image){
  if(!zoomFont){
   zoomFont=[[NSPanel alloc]initWithContentRect:RECT(0,0,780,210) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
   zoomFont.contentView=[[NSImageView alloc]initWithFrame:RECT(0,0,780,210)];
   zoomFont.level=NSFloatingWindowLevel;zoomFont.releasedWhenClosed=NO;zoomFont.hidesOnDeactivate=NO;[zoomFont center];
  }
  NSImageView*i=(NSImageView*)zoomFont.contentView;i.imageScaling=NSImageScaleProportionallyUpOrDown;i.image=view.image;tone(i,@"ECF5EF",0);
  zoomFont.title=F(@"%@ · 猫啃网试排",r[@"name"]);[zoomFont makeKeyAndOrderFront:nil];return;
 }
 if(view.placeholder.tag==1&&[self mkDirect:r]){[self loadFont:[self mkDirect:r] save:0];return;}
 if(!autoOnline)[trials removeAllObjects];[trials addObject:r[@"article"]];[self draw];
 [self note:@"加载猫啃字样，载入后再次点击预览可放大。"];
}
-(void)filter{[self fillRows:NO];}
-(void)refreshRows{[self fillRows:YES];}
-(void)toggleInstalled:(id)sender{
 [PREF setBool:![PREF boolForKey:@"hideInstalled424"] forKey:@"hideInstalled424"];
 installed=fontRows();[self filter];
}
-(void)fillRows:(BOOL)keep{
 BOOL browse=!imageData&&!mode.selectedSegment;
 language.hidden=!browse;
 for(NSButton*b in language.subviews){
  BOOL on=fontScope==b.tag;
  paint(b,b.title,on?mint:cell,on?@"FFFFFF":white,12);
  [b setAccessibilityValue:@(on)];
 }
 BOOL directory=browse&&fontScope==3;
 showInstalled.hidden=!browse||directory;
 search.placeholderString=directory?@"搜索猫啃字体、作者、风格或许可":@"搜索字体名或字重";
 BOOL hide=browse&&!directory&&[PREF boolForKey:@"hideInstalled424"];
 NSMutableSet*names=nil;
 if(browse){
  paint(showInstalled,hide?@"○ 显示已安装":@"✓ 显示已安装",hide?cell:mint,hide?white:@"FFFFFF",11);
  if(hide){
   names=[NSMutableSet set];
   for(NSDictionary*item in installed)[names unionSet:item[@"aliases"]];
   [names removeObject:@""];
  }
 }
 tagBar.hidden=!browse;search.superview.frame=browse?RECT(16,329+sampleGrowth,320+extraWidth,27):RECT(16,267+sampleGrowth,320+extraWidth,28);search.frame=RECT(5,5,310+extraWidth,18);scroll.frame=browse?RECT(16,363+sampleGrowth,320+extraWidth,201+tall-sampleGrowth):RECT(16,303+sampleGrowth,320+extraWidth,264+tall-sampleGrowth);
 [mode setWidth:imageData?159+extraWidth/2:238+extraWidth forSegment:0];[mode setWidth:imageData?159+extraWidth/2:80 forSegment:1];
 [mode setLabel:imageData?@"本机识别":@"免费字体" forSegment:0];
 [mode setLabel:imageData?@"联网识别":@"收藏" forSegment:1];
 NSString*q=faceKey(search.stringValue);
 NSArray*source=imageData?(mode.selectedSegment?webList:hits):(mode.selectedSegment?stars:directory?maoken:catalog);
 NSMutableArray*visible=[NSMutableArray array];
 for(NSDictionary*r in source)if((!browse||[activeTag isEqual:@"全部"]||[[r[@"category"] componentsSeparatedByString:@" "] containsObject:activeTag])&&(!q.length||[r[@"index"]containsString:q])){
  if(browse&&(fontScope==1||fontScope==2)){
    BOOL chinese=[[r[@"category"] componentsSeparatedByString:@" "] containsObject:@"中文"];
    if(chinese!=(fontScope==1))continue;
  }
  if(hide){
   NSString*file=r[@"file"],*ps=[[loaded objectForKey:file]fontName]?:file.stringByDeletingPathExtension;
   if([names containsObject:faceKey(ps)]||[names containsObject:faceKey(r[@"name"])])continue;
  }
  [visible addObject:r];
 }
 if(q.length&&imageData&&mode.selectedSegment==0){
   NSMutableSet*ids=[NSMutableSet set];for(NSDictionary*r in visible)if(r[@"ps"])[ids addObject:r[@"ps"]];
   for(NSDictionary*r in installed)if([r[@"index"]containsString:q]&&![ids containsObject:r[@"ps"]])[visible addObject:r];
 }
 shown=visible;drawing=YES;CGFloat offset=keep?scroll.contentView.bounds.origin.y:0;
 [results setFrameSize:NSMakeSize(scroll.contentSize.width,MAX(scroll.contentSize.height,shown.count*rowH))];[scroll.contentView scrollToPoint:NSMakePoint(0,MIN(offset,results.frame.size.height-scroll.bounds.size.height))];[scroll reflectScrolledClipView:scroll.contentView];drawing=NO;[self draw];
}
-(void)scrolled:(NSNotification*)n{if(!drawing&&current!=(NSInteger)floor(scroll.contentView.bounds.origin.y/rowH))[self draw];}
-(void)draw{
 if(drawing)return;
 CGFloat rowExtra=MIN(extraWidth,scroll.contentView.bounds.size.width-320);
 for(NSView*v in results.subviews.copy)[v removeFromSuperview];
 current=MAX(0,(NSInteger)floor(scroll.contentView.bounds.origin.y/rowH));
 BOOL directory=!imageData&&!mode.selectedSegment&&fontScope==3;
 counter.stringValue=directory?F(@"猫啃网 · %lu 项",shown.count):F(@"%lu 项",shown.count);
 if(!shown.count){
   NSString*empty=@"没有匹配项，试试缩短名称。";
   if(!search.stringValue.length&&!directory&&(imageData||mode.selectedSegment||[activeTag isEqual:@"全部"])){
    if(!imageData)empty=mode.selectedSegment?@"还没有收藏，点字体旁的星标即可收藏。":([PREF boolForKey:@"hideInstalled424"]?@"没有未安装的字体，开启「显示已安装」可查看。":@"暂无免费字体。");
    else if(mode.selectedSegment)empty=pending?@"正在联网识别…":webError?:@"点击上方上传按钮，获取联网结果。";
    else empty=ranking?@"正在比较原图字形…":!test.stringValue.length?@"请核对或输入图中文字。":@"暂无本机匹配项。";
   }
   label(results,empty,RECT(3,70,314,38),12,soft,.2);
 }
 NSMutableArray*requests=[NSMutableArray array];
 for(NSInteger i=MAX(0,current-1);i<MIN((NSInteger)shown.count,current+3+(NSInteger)ceil(scroll.bounds.size.height/rowH));i++){
   NSDictionary*r=shown[i];NSString*name=r[@"name"],*ps=r[@"ps"],*file=r[@"file"];
   if(r[@"article"]){
    NSView*row=[[Surface alloc]initWithFrame:RECT(0,i*rowH,320+rowExtra,rowH-5)];tone(row,@"ECF5EF",9);[results addSubview:row];
    NSDictionary*c=[self mkDirect:r],*local=[self mkLocal:r];
    NSFont*face=local?[NSFont fontWithName:local[@"ps"] size:26]:c?[loaded objectForKey:c[@"file"]]:nil;
    NSTextField*title=label(row,name,RECT(7,6,169+rowExtra,20),12,white,.34);
    title.toolTip=F(@"%@ · %@ · %@ · %@",name,r[@"author"],r[@"style"],r[@"license"]);title.lineBreakMode=NSLineBreakByTruncatingTail;
    label(row,local?@"已安装":@"免费网盘",RECT(178+rowExtra,7,55,18),10,mint,.2);
    key(row,RECT(232+rowExtra,3,53,22),@"详情",nil,self,@selector(article:),cell,white).tag=i;
    key(row,RECT(290+rowExtra,3,26,22),@"",@"doc.on.doc",self,@selector(copyDirectoryName:),cell,white).tag=i;
    MKSample*v=[[MKSample alloc]initWithFrame:RECT(7,28,146+rowExtra,rowH-38)];
    v.imageScaling=NSImageScaleProportionallyUpOrDown;v.imageAlignment=NSImageAlignLeft;
    v.article=r[@"article"];v.ink=F(@"#%@",Hex(uiColor(white)));[row addSubview:v];
    NSString*txt=test.stringValue.length?test.stringValue:@"包装设计 Aa 123";
    v.words=[txt substringWithRange:[txt rangeOfComposedCharacterSequencesForRange:NSMakeRange(0,MIN(48,txt.length))]];
    v.toolTip=title.toolTip;
    v.placeholder=label(v,@"点预览加载字样",RECT(1,(NSHeight(v.bounds)-18)/2,NSWidth(v.bounds)-1,18),11,soft,.1);
    if(face){
     NSString*missing=@"";
     NSString*valid=visibleSample(face,v.words,&missing);
     if(valid.length){
      NSFont*large=CFBridgingRelease(CTFontCreateCopyWithAttributes((__bridge CTFontRef)face,88,NULL,NULL));
      NSDictionary*attrs=@{NSFontAttributeName:large,NSForegroundColorAttributeName:uiColor(white)};
      NSSize size=[valid sizeWithAttributes:attrs];size.width=ceil(size.width+6);size.height=ceil(size.height+8);
      if(size.width<9000&&size.height<512)[v show:[NSImage imageWithSize:size flipped:YES drawingHandler:^BOOL(NSRect r){[valid drawAtPoint:NSMakePoint(3,4) withAttributes:attrs];return YES;}]];
     }
     if(missing.length)v.toolTip=F(@"预览缺字：%@",missing);
    }
    BOOL visible=i>=current&&i<=current+(NSInteger)ceil(scroll.bounds.size.height/rowH);
    if(!v.image)[mk add:v to:requests automatic:(visible&&autoOnline)||[trials containsObject:v.article]];
    key(row,RECT(160+rowExtra,33,49,30),@"应用",nil,self,@selector(applyMK:),mint,@"FFFFFF").tag=i;
    NSButton*trial=key(row,RECT(212+rowExtra,33,49,30),@"预览",nil,self,@selector(tryMK:),cell,white);trial.tag=i;trial.toolTip=@"用输入文字试排，载入后再点可放大";
    NSButton*save=key(row,RECT(264+rowExtra,33,49,30),@"下载",nil,self,@selector(downloadMK:),cell,white);save.tag=i;save.toolTip=@"仅下载到「下载」文件夹，不安装、不应用。";
    continue;
   }
   NSDictionary*local=[self localFor:r];
   NSString*post=local[@"ps"];
   
   if(!post&&file&&[loaded objectForKey:file]){NSFont*f=[loaded objectForKey:file];post=installedFace(installed,f.fontName)[@"ps"];}
   BOOL family=NO;
   if(!post){
    NSString*k=faceKey(file?file.stringByDeletingPathExtension:name);
    for(NSDictionary*item in installed){for(NSString*f in item[@"fam"])if(f.length>1&&[k hasPrefix:f]){family=YES;break;}if(family)break;}
   }
   if(!post&&!file&&imageData){
    NSDictionary*c=freeFace(catalog,ps?:name)?:freeFace(catalog,name);
    if(c){NSMutableArray*copy=shown.mutableCopy;NSMutableDictionary*merged=r.mutableCopy;[merged addEntriesFromDictionary:c];merged[@"name"]=name;copy[i]=r=merged;shown=copy;file=c[@"file"];}
   }
   NSView*row=[[Surface alloc]initWithFrame:RECT(0,i*rowH,320+rowExtra,rowH-5)];tone(row,@"ECF5EF",9);[results addSubview:row];
   NSTextField*title=label(row,name,RECT(7,6,178+rowExtra,20),12,white,.34);title.lineBreakMode=NSLineBreakByTruncatingTail;title.maximumNumberOfLines=1;title.toolTip=F(@"%@  %@",name,post?:file?:@"");
   NSString*badge=post?@"已安装":file?@"免费 OFL":family?@"同族异款":@"未安装";
   if(r[@"dist"]&&imageData)badge=file?(post?@"免费·已装":@"扩展相似"):@"本机相似";
   if(same(r[@"origin"],@"联网"))badge=post?@"联网·已装":file?@"联网·可下载":@"联网·未装";
   else if(same(r[@"origin"],@"图层原名"))badge=post?@"原字·已装":@"原字·未装";
   else if(r[@"origin"]&&!post)badge=r[@"origin"];
   if(r[@"sourceName"])title.toolTip=F(@"%@ · %@",r[@"sourceName"],post?:@"本机未安装");
   label(row,badge,RECT(185+rowExtra,7,78,18),10,post?mint:soft,.2);
   NSFont*font=post?[NSFont fontWithName:post size:26]:file?[loaded objectForKey:file]:nil;
   CGFloat sampleWidth=rowExtra+(file&&(!post||!imageData)?144:170);
   NSString*txt=test.stringValue;
   NSString*missing=@"";
   if(font)txt=visibleSample(font,txt,&missing);
   if(font&&txt.length){
    NSFont*face=CFBridgingRelease(CTFontCreateCopyWithAttributes((__bridge CTFontRef)font,26,NULL,NULL))?:font;
    CGFloat width=[txt sizeWithAttributes:@{NSFontAttributeName:face}].width;
    CGFloat point=MAX(10,MIN((missing.length?20:26)+(rowH-78)*.7,26*(sampleWidth-11)/MAX(1,width)));
    NSTextField*preview=label(row,txt,RECT(7,missing.length?26:31,sampleWidth,(missing.length?28:38)+rowH-78),point,white,0);
    preview.font=CFBridgingRelease(CTFontCreateCopyWithAttributes((__bridge CTFontRef)face,point,NULL,NULL))?:face;
    preview.lineBreakMode=NSLineBreakByTruncatingTail;preview.toolTip=txt;
   }else if(!missing.length)label(row,!txt.length?@"请填写图中文字":file?@"点预览加载原文字样":@"可在应用内查官网试排",RECT(8,36,144+rowExtra,26),11,soft,.1);
   if(missing.length){
    NSString*detail=F(@"预览缺字：%@",missing);
    if(!txt.length)label(row,@"无可预览字符",RECT(8,29,sampleWidth,22),12,soft,.1);
    NSTextField*note=label(row,detail,RECT(8,rowH-24,sampleWidth,17),11,soft,.1);
    note.lineBreakMode=NSLineBreakByTruncatingTail;note.toolTip=detail;
   }
   BOOL fav=NO;for(NSDictionary*j in stars)if(same(j[@"name"],name)){fav=YES;break;}
   key(row,RECT(264+rowExtra,3,25,22),fav?@"★":@"☆",nil,self,@selector(star:),cell,white).tag=i;
   key(row,RECT(290+rowExtra,3,26,22),@"",@"doc.on.doc",self,@selector(copyName:),cell,white).tag=i;
   if(post&&(imageData||!file)){
    key(row,RECT(193+rowExtra,33,57,30),@"应用",nil,self,@selector(applyRow:),mint,@"FFFFFF").tag=i;
    key(row,RECT(255+rowExtra,33,58,30),@"复制",nil,self,@selector(copyName:),cell,white).tag=i;
   }
   else if(file){
    key(row,RECT(160+rowExtra,33,49,30),@"应用",nil,self,@selector(applyRow:),mint,@"FFFFFF").tag=i;
    key(row,RECT(212+rowExtra,33,49,30),font?@"许可":@"预览",nil,self,font?@selector(license:):@selector(fetch:),cell,white).tag=i;
    key(row,RECT(264+rowExtra,33,49,30),@"下载",nil,self,@selector(saveFont:),cell,white).tag=i;
   }else{
    key(row,RECT(178+rowExtra,33,67,30),@"找相似",nil,self,@selector(similar:),cell,white).tag=i;
    NSButton*trial=key(row,RECT(248+rowExtra,33,66,30),@"试排",nil,self,@selector(source:),mint,@"FFFFFF");trial.tag=i;trial.toolTip=@"在工具箱内向方正或华康官网提交字体名和试排文字。";
   }
 }
 [mk display:requests];
}
-(void)star:(NSButton*)b{
 NSDictionary*r=shown[b.tag];NSInteger i=[stars indexOfObjectPassingTest:^BOOL(NSDictionary*j,NSUInteger idx,BOOL*stop){return same(j[@"name"],r[@"name"]);}];
 if(i==NSNotFound){NSMutableDictionary*record=r.mutableCopy;[record removeObjectForKey:@"aliases"];[stars insertObject:record atIndex:0];}else [stars removeObjectAtIndex:i];
 [PREF setObject:stars forKey:@"favorites41"];if(!imageData&&mode.selectedSegment==1)[self refreshRows];else [self draw];
}
-(NSDictionary*)localFor:(NSDictionary*)r{
 NSString*file=r[@"file"],*ps=r[@"ps"];
 if(file&&!ps)ps=[[loaded objectForKey:file]fontName]?:[file stringByDeletingPathExtension];
 return installedFace(installed,ps?:r[@"name"])?:installedFace(installed,r[@"name"]);
}
-(void)copyDirectoryName:(NSButton*)b{copyText(shown[b.tag][@"name"]);[self note:@"已复制字体名称。"];}
-(void)copyName:(NSButton*)b{
 NSDictionary*r=shown[b.tag],*l=[self localFor:r];
 NSString*name=l[@"ps"]?:r[@"ps"]?:r[@"name"];
 NSFont*f=l?[NSFont fontWithName:l[@"ps"] size:20]:nil;
 if(!f&&r[@"file"]){f=[loaded objectForKey:r[@"file"]];name=f.fontName?:[r[@"file"]stringByDeletingPathExtension];}
 if(_forCorel&&_forCorel())name=f?corelNames(f).firstObject:r[@"name"];
 copyText(name);[self note:F(@"已复制 %@，粘贴到设计软件的字体搜索框。",name)];
}
-(void)applyRow:(NSButton*)b{
 NSDictionary*r=shown[b.tag];installed=fontRows();NSDictionary*l=[self localFor:r];
 if(l){if(_applyTarget)_applyTarget(l[@"ps"]);return;}
 if(!r[@"file"]){[self note:@"该字体不在本机，请先从授权来源安装。"];return;}
 [self loadFont:r save:2];
}
-(void)finishInstall:(NSString*)ps target:(int)pid ticket:(NSInteger)ticket tries:(int)n{
 if(!pid||!_targetPID||pid!=_targetPID()||ticket!=generation||page.hidden||!window.visible){
  [self note:@"已安装。选区或软件可能已变，请核对后点应用。"];return;
 }
 installed=fontRows();NSDictionary*l=installedFace(installed,ps);
 // AppKit's enumerated font list can lag behind direct PostScript lookup.
 if(!l&&[[NSFont fontWithName:ps size:20].fontName isEqual:ps])l=@{@"ps":ps};
 if(l){if(!imageData&&!mode.selectedSegment)[self refreshRows];else [self draw];if(_applyTarget)_applyTarget(l[@"ps"]);return;}
 if(n>0){after(.55,^{[self finishInstall:ps target:pid ticket:ticket tries:n-1];});return;}
 [self note:@"已保存到用户字体目录，系统暂未启用，请在字体册检查。"];
}
-(NSURL*)fontInstallFolder{return [[NSFileManager.defaultManager URLsForDirectory:NSLibraryDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"Fonts" isDirectory:YES];}
-(void)installAndApply:(NSData*)data font:(NSFont*)font row:(NSDictionary*)r{
 int pid=_targetPID?_targetPID():0;NSInteger ticket=generation;
 if(!pid){[self note:@"请先打开设计软件并选择可编辑文字。"];return;}
 void(^install)(void)=^{
   if(!self->_targetPID||pid!=self->_targetPID()||ticket!=self->generation||self->page.hidden||!self->window.visible){[self note:@"目标已切换，已取消安装。"];return;}
   self->installed=fontRows();
   if(!installedFace(self->installed,font.fontName)){
    NSURL*dir=[self fontInstallFolder];
    NSURL*dst=[dir URLByAppendingPathComponent:r[@"file"]];
    if(![data writeToURL:dst options:NSDataWritingWithoutOverwriting error:NULL]){[self note:@"未能安装，未覆盖同名文件。可下载后用字体册检查。"];return;}
   }
   if(r[@"article"])[PREF setObject:font.fontName forKey:F(@"mkPostScript.%@",r[@"article"])];
   [self note:@"等待 macOS 启用字体…"];
   after(.65,^{[self finishInstall:font.fontName target:pid ticket:ticket tries:6];});
 };
 if([r[@"autoInstall"] boolValue]){install();return;}
 NSAlert*a=[NSAlert new];a.messageText=F(@"安装并应用「%@」？",r[@"name"]);
 a.informativeText=@"将安装到当前用户的字体目录，并应用到当前软件选中的可编辑文字。请保持选区不变。";
 [a addButtonWithTitle:@"安装并应用"];[a addButtonWithTitle:@"取消"];
 [a beginSheetModalForWindow:window completionHandler:^(NSModalResponse result){
   if(result!=NSAlertFirstButtonReturn)return;
   install();
 }];
}
-(void)similar:(NSButton*)b{
 mode.selectedSegment=0;[self change:nil];
}
-(void)source:(NSButton*)b{
 NSDictionary*r=shown[b.tag];if(!official)official=[OfficialPreview new];
 [official show:r[@"sourceName"]?:r[@"name"] text:test.stringValue];
}
-(void)updateAuto{
 paint(autoKey,autoOnline?@"✓ 自动联网":@"○ 自动联网",autoOnline?mint:cell,autoOnline?@"FFFFFF":white,12);
 paint(lookup,@"上传并识别",mint,@"FFFFFF",12);
 scopeNote.stringValue=autoOnline?@"导入即上传样图至 YuzuMarker":@"仅手动上传至 YuzuMarker";
 autoKey.toolTip=@"开启后，读取选区、打开、拖入或粘贴图片会将样图发送到 YuzuMarker。";
}
-(void)switchOnline:(id)s{
 autoOnline=!autoOnline;[trials removeAllObjects];if(!imageData&&fontScope==3)[self draw];[PREF setBool:!autoOnline forKey:@"offlineOnly418"];
 [self updateAuto];
 if(!autoOnline){uploadID++;[pending cancel];pending=nil;if(imageData)[self mergeResults];[self note:@"已关闭自动联网，之后导入的图片只在本机比对。"];}
 else if(imageData)[self online:nil];
 else [self note:@"已开启，之后每次导入的样图会自动上传至 YuzuMarker。"];
}
-(void)license:(NSButton*)b{[NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:shown[b.tag][@"ofl"]]];}
-(void)fetch:(NSButton*)b{[self loadFont:shown[b.tag] save:NO];}
-(void)saveFont:(NSButton*)b{[self loadFont:shown[b.tag] save:YES];}
-(void)loadFont:(NSDictionary*)r save:(NSInteger)save{
 NSInteger requestTicket=generation;int requestPID=save==2&&_targetPID?_targetPID():0;
 NSString*file=r[@"file"];
 if(!file.length||!same(file,file.lastPathComponent))return;
 NSDictionary*trusted=nil;for(NSDictionary*o in [catalog arrayByAddingObjectsFromArray:mkExtra])if(same(file,o[@"file"])&&same(r[@"url"],o[@"url"])){trusted=o;break;}
 if(!trusted){[self note:@"请在免费字体库中重新搜索该字体。"];return;}r=trusted;
 [self note:F(@"正在从字体库获取 %@ …",file)];
 NSURL*url=[NSURL URLWithString:r[@"url"]];
 if(!same(url.host,@"raw.githubusercontent.com")||!same(url.scheme,@"https"))return;
 void(^complete)(NSData*,BOOL)=^(NSData*d,BOOL valid){
   dispatch_async(dispatch_get_main_queue(),^{
    if(!valid||d.length!=[r[@"size"]unsignedIntegerValue]){
     if(save==2&&requestTicket==self->generation&&requestPID&&requestPID==self->_targetPID()&&!self->page.hidden&&self->fontScope==3){
      for(NSDictionary*m in self->maoken)if([m[@"name"] isEqual:r[@"alias"]]){[self mkApplySite:m];return;}
     }
     [self note:@"未能取得完整字体，请检查网络后重试。"];return;}
    CGDataProviderRef p=CGDataProviderCreateWithCFData((__bridge CFDataRef)d);CGFontRef g=CGFontCreateWithDataProvider(p);CGDataProviderRelease(p);
    if(!g){[self note:@"无法解析字体，未保存。"];return;}
    NSFont*f=CFBridgingRelease(CTFontCreateWithGraphicsFont(g,26,NULL,NULL));CGFontRelease(g);
    if(!f){[self note:@"未能载入字体。"];return;}
    [self->loaded setObject:f forKey:file cost:d.length];self->seenFonts[file]=r;[self draw];[self note:F(@"%@ 已载入试排，未安装。许可可在字库中查看。",file)];
    if(save==2){
     if(requestTicket!=self->generation||!requestPID||requestPID!=self->_targetPID()||self->page.hidden){[self note:@"目标已切换或未打开，未自动应用。"];return;}
     NSDictionary*install=r;
     if(self->fontScope==3)for(NSDictionary*m in self->maoken)if([m[@"name"]isEqual:r[@"alias"]]){
      install=@{@"article":m[@"article"],@"name":F(@"%@ · %@",m[@"name"],f.displayName?:f.fontName),@"file":file};break;
     }
     [self installAndApply:d font:f row:install];return;
    }
    if(save){
     NSSavePanel*s=[NSSavePanel savePanel];s.nameFieldStringValue=file;s.directoryURL=[NSFileManager.defaultManager URLsForDirectory:NSDownloadsDirectory inDomains:NSUserDomainMask].firstObject;
     [s beginSheetModalForWindow:self->window completionHandler:^(NSModalResponse v){
       if(v==NSModalResponseOK){BOOL ok=[d writeToURL:s.URL atomically:YES];if(ok)[NSWorkspace.sharedWorkspace activateFileViewerSelectingURLs:@[s.URL]];[self note:ok?@"已保存。双击字体文件可在「字体册」安装。":@"文件保存失败。"];}
     }];
    }
   });
 };
 [[fontSession dataTaskWithURL:url completionHandler:^(NSData*d,NSURLResponse*response,NSError*error){
  complete(d,!error&&[(NSHTTPURLResponse*)response statusCode]==200);
 }]resume];
}
-(void)stopExpansion{
 for(NSURLSessionTask*t in jobs)[t cancel];jobs=nil;
 paint(expandKey,@"扩展比对",cell,white,12);
}
-(void)expandFonts:(id)sender{
 if(jobs){[self stopExpansion];[self note:@"已停止扩展比对。"];return;}
 if(!imageData||!test.stringValue.length||test.stringValue.length>48){[self note:@"请先载入样图，核对单行文字后再扩展比对。"];return;}
 BOOL cn=[test.stringValue rangeOfCharacterFromSet:[NSCharacterSet characterSetWithRange:NSMakeRange(0x3400,0x6c00)]].location!=NSNotFound;
 NSArray*names=cn?@[@"ZCOOLKuaiLe",@"MaShanZheng",@"Huninn",@"ZCOOLXiaoWei",@"ZCOOLQingKeHuangYou",@"LXGWMarkerGothic",@"ZhiMangXing",@"LongCang",@"LiuJianMaoCao"]:@[@"Lobster",@"BebasNeue",@"Pacifico",@"Anton",@"Poppins-Bold",@"Lato"];
 mode.selectedSegment=0;[self change:nil];
 NSMutableArray*batch=[NSMutableArray array];jobs=batch;
 __block int done=0,ok=0;
 NSUInteger total=0;int candidates=0;
 for(NSString*n in names){
  NSDictionary*r=freeFace(catalog,n);if(!r||[self localFor:r])continue;
  NSString*file=r[@"file"];NSUInteger size=[r[@"size"]unsignedIntegerValue];
  if(candidates>=6||total+size>32*1024*1024)continue;
  candidates++;total+=size;
  if([loaded objectForKey:file])continue;
  NSURL*u=[NSURL URLWithString:r[@"url"]];if(!same(u.host,@"raw.githubusercontent.com")||!same(u.scheme,@"https"))continue;
  NSURLSessionDataTask*t=[fontSession dataTaskWithURL:u completionHandler:^(NSData*d,NSURLResponse*response,NSError*err){
    NSFont*f=nil;
    if(!err&&d.length==size&&[(NSHTTPURLResponse*)response statusCode]==200){
      CGDataProviderRef p=CGDataProviderCreateWithCFData((__bridge CFDataRef)d);
      CGFontRef g=p?CGFontCreateWithDataProvider(p):NULL;if(p)CGDataProviderRelease(p);
      if(g){f=CFBridgingRelease(CTFontCreateWithGraphicsFont(g,26,NULL,NULL));CGFontRelease(g);}
    }
    dispatch_async(dispatch_get_main_queue(),^{
     if(self->jobs!=batch)return;
     if(f){[self->loaded setObject:f forKey:file cost:size];self->seenFonts[file]=r;ok++;}
     done++;[self note:F(@"扩展比对 %d / %lu · 已载入 %d 款，不安装字体。",done,batch.count,ok)];
     if(done==batch.count){
       [self stopExpansion];
       if(ok)[self recalculate];else [self note:@"开源字体未能加载，请检查网络后重试。原有结果已保留。"];
     }
    });
  }];[batch addObject:t];
 }
 if(!batch.count){[self stopExpansion];[self recalculate];return;}
 paint(expandKey,@"停止加载",cell,white,12);
 [self note:F(@"临时加载 %lu 款开源字体 · 不上传样图，不安装。",batch.count)];
 for(NSURLSessionTask*t in batch)[t resume];
}
-(void)clear:(id)sender{
 [self stopExpansion];
 [NSObject cancelPreviousPerformRequestsWithTarget:self];generation++;taskID++;uploadID++;localList=webList=ranked=remote=nil;webError=nil;[self updateAuto];scopeNote.textColor=uiColor(soft);ranking=NO;[pending cancel];pending=nil;sample.image=nil;imageData=nil;knownFace=nil;hits=nil;caption.hidden=NO;test.stringValue=@"包装设计 Aa 123";mode.selectedSegment=0;[self change:nil];[self note:@"已清空本次图片与结果。"];
}
-(void)file:(id)s{
 NSOpenPanel*o=NSOpenPanel.openPanel;o.allowedContentTypes=@[UTTypeImage,UTTypePDF];[o beginSheetModalForWindow:window completionHandler:^(NSModalResponse v){if(v==NSModalResponseOK)[self receive:[[NSImage alloc]initWithContentsOfURL:o.URL] face:nil];}];
}
-(void)pastePic:(id)s{
 NSPasteboard*p=NSPasteboard.generalPasteboard;NSImage*im=[[NSImage alloc]initWithPasteboard:p];if(!im){NSURL*u=[NSURL URLFromPasteboard:p];if(u.isFileURL)im=[[NSImage alloc]initWithContentsOfURL:u];}
 [self receive:im face:nil];
}
-(void)grab:(id)s{if(_readTarget)_readTarget();}
-(void)receive:(NSImage*)im face:(NSString*)face{
 NSSize size=im.size;if(!(size.width>0&&size.height>0)){[self note:@"没有读到图像，请选中完整文字或粘贴截图。"];return;}
 [self clear:nil];knownFace=face;NSInteger seq=generation;
 double scale=MIN(1600/MAX(size.width,size.height),4);
 int w=MAX(1,round(size.width*scale)),h=MAX(1,round(size.height*scale));
 NSBitmapImageRep*b=[[NSBitmapImageRep alloc]initWithBitmapDataPlanes:NULL pixelsWide:w+16 pixelsHigh:h+16 bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
 [NSGraphicsContext saveGraphicsState];NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithBitmapImageRep:b];
 [im drawInRect:NSMakeRect(8,8,w,h)];[NSGraphicsContext restoreGraphicsState];
 double sum=0,total=0;
 for(int j=0;j<h+16;j+=2)for(int i=0;i<w+16;i+=2){unsigned char*p=b.bitmapData+j*b.bytesPerRow+i*4;sum+=p[0]+p[1]+p[2];total+=p[3];}
 BOOL light=total&&sum>total*2.5&&total<(w+16)*(h+16)*45.;
 [NSGraphicsContext saveGraphicsState];NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithBitmapImageRep:b];
 [(light?NSColor.blackColor:NSColor.whiteColor)setFill];NSRectFill(NSMakeRect(0,0,w+16,h+16));[im drawInRect:NSMakeRect(8,8,w,h)];[NSGraphicsContext restoreGraphicsState];
 imageData=[b representationUsingType:NSBitmapImageFileTypePNG properties:@{}];sample.image=[[NSImage alloc]initWithData:imageData];caption.hidden=YES;test.stringValue=@"";
 if(!autoOnline)[self note:@"已读取，未上传。请核对图中文字，转曲字可选离线比对或上传识别。"];
 [self mergeResults];if(face.length){[self note:F(@"原文字图层的字体为 %@",face)];}
 if(autoOnline)[self online:nil];
 NSData*data=imageData;
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{NSString*str=inferText(data);
   dispatch_async(dispatch_get_main_queue(),^{if(seq!=self->generation||self->test.stringValue.length)return;
     if(str.length){self->test.stringValue=str;[self draw];[self recalculate];}
     else if(!face.length&&!self->pending)[self note:@"请在输入框手动输入图片中的文字，以生成同字预览。"];
   });
 });
}
-(void)mergeResults{
 NSMutableArray*web=[NSMutableArray array],*all=[NSMutableArray array];
 NSMutableSet*used=[NSMutableSet set];
 for(NSDictionary*r in remote){
  NSString*n=r[@"name"];NSString*k=faceKey(n);
  if(!k.length||[used containsObject:k])continue;
  [used addObject:k];
  NSMutableDictionary*m=[(installedFace(installed,n)?:freeFace(catalog,n)?:r) mutableCopy];
  m[@"index"]=F(@"%@%@%@",m[@"index"]?:@"",k,r[@"index"]?:@"");
  m[@"origin"]=@"联网";m[@"sourceName"]=n;[web addObject:m];
 }
 webList=web;
 NSDictionary*original=knownFace.length?installedFace(installed,knownFace):nil;
 if(knownFace.length){
   NSMutableDictionary*m=[(original?:freeFace(catalog,knownFace)?:@{@"name":knownFace,@"index":faceKey(knownFace)}) mutableCopy];
   m[@"origin"]=@"图层原名";m[@"sourceName"]=knownFace;[all addObject:m];
 }
 NSMutableArray*extras=[NSMutableArray array],*locals=[NSMutableArray array];
 for(NSDictionary*r in ranked){
   if(r[@"file"]){
     if(![loaded objectForKey:r[@"file"]]||[self localFor:r])continue;
     [extras addObject:r];
   }else{
     if(original&&same(original[@"ps"],r[@"ps"]))continue;
     [locals addObject:r];
   }
   [all addObject:r];
 }
 localList=locals;
 NSUInteger best=locals.count;
 NSString*extra=extras.count?F(@" · 扩展 %lu",extras.count):@"";
 scopeNote.stringValue=pending?@"YuzuMarker 识别中 · 先看本机":webError?:remote.count?F(@"YuzuMarker 联网 %lu · 本机 %lu%@",web.count,best,extra):F(@"本机 %lu%@",best,extra);
 scopeNote.textColor=uiColor(webError?@"A74C0D":soft);
 hits=all;[self refreshRows];
}
-(void)local:(id)s{
 mode.selectedSegment=0;search.stringValue=@"";
 [self recalculate];
}
-(void)recalculate{
 NSInteger seq=++taskID;NSString*text=[test.stringValue stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
 ranking=NO;
 if(!imageData||!text.length||text.length>48){ranked=nil;[self mergeResults];[self note:@"请先加载单行图片，并核对 1 至 48 个图中文字。"];return;}
 installed=fontRows();NSArray*fonts=installed;NSData*data=imageData;
 NSMutableDictionary*cache=[NSMutableDictionary dictionary],*byPS=[NSMutableDictionary dictionary];
 for(NSDictionary*r in catalog){
  NSString*file=r[@"file"];NSFont*f=[loaded objectForKey:file];
  if(f)cache[file]=f;
  byPS[faceKey([file stringByDeletingPathExtension])]=r;
 }
 NSArray*db=[seenFonts objectsForKeys:cache.allKeys notFoundMarker:NSNull.null];
 ranking=YES;[self mergeResults];if(!pending)[self note:@"正在逐字比对本机和免费字库…"];
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
   NSBitmapImageRep*b=[[NSBitmapImageRep alloc]initWithData:data];GlyphMask ref;NSMutableArray*rows=[NSMutableArray array];
   int pieces=(int)text.length;
   for(int i=0;i<pieces;i++){unichar c=[text characterAtIndex:i];if(c<0x3400||c>0x9fff){pieces=0;break;}}
   NSUInteger count=0,packs=0;
   if(pictureMask(b.CGImage,pieces,&ref))for(NSDictionary*r in [fonts arrayByAddingObjectsFromArray:db])@autoreleasepool{
    NSFont*f=r[@"ps"]?[NSFont fontWithName:r[@"ps"] size:80]:cache[r[@"file"]];
    GlyphMask mask;if(!f||!typeMask(f,text,pieces,&mask))continue;
    if(r[@"file"])packs++;else count++;
    NSMutableDictionary*m=r.mutableCopy;m[@"dist"]=@(maskDistance(&ref,&mask));
    NSString*ps=r[@"ps"];
    if([ps hasPrefix:@"PingFang"]&&ps.length>10){
      m[@"regionGroup"]=[ps substringFromIndex:10];m[@"tie"]=@([ps hasPrefix:@"PingFangSC"]?0:1);
    }[rows addObject:m];
    if(ps){NSDictionary*c=byPS[faceKey(ps)];if(c&&!cache[c[@"file"]]){
       NSMutableDictionary*v=c.mutableCopy;v[@"dist"]=m[@"dist"];[rows addObject:v];packs++;
    }}
   }
   [rows sortUsingDescriptors:@[[NSSortDescriptor sortDescriptorWithKey:@"dist" ascending:YES],[NSSortDescriptor sortDescriptorWithKey:@"tie" ascending:YES]]];
   NSMutableSet*seen=[NSMutableSet set];
   for(NSDictionary*r in rows.copy)if(r[@"regionGroup"]){
    NSString*k=F(@"%@-%.6f",r[@"regionGroup"],[r[@"dist"]doubleValue]);
    if([seen containsObject:k])[rows removeObjectIdenticalTo:r];else [seen addObject:k];
   }
   dispatch_async(dispatch_get_main_queue(),^{
    if(seq!=self->taskID)return;
    self->ranking=NO;self->ranked=rows;[self mergeResults];
    if(!self->pending&&!self->webError&&self->remote.count)[self note:@"联网和本机候选已分栏。相似款供对照，请核对原字。"];
    else if(!self->pending&&!self->webError)[self note:rows.count?F(@"已比对本机 %lu 款、免费 %lu 款。相似款供对照，艺术字可能没有原字体。",count,packs):@"没有找到可比对的字形，请核对文字。"];
   });
 });
}
-(void)online:(id)s{
 if(!imageData){[self note:@"请先读取选区或导入截图。"];return;}
 if(pending){[self note:@"正在等待公共服务返回结果，请稍候。"];return;}
 NSInteger seq=++uploadID;webError=nil;mode.selectedSegment=s?1:0;[self change:nil];
 if(!ranking&&!ranked&&test.stringValue.length)[self recalculate];
 NSMutableURLRequest*req=[NSMutableURLRequest requestWithURL:[NSURL URLWithString:@"https://gyrojeff-yuzumarker-fontdetection.hf.space/api/predict"]];req.HTTPMethod=@"POST";req.timeoutInterval=65;
 [self requestFonts:req sequence:seq retry:YES];
}
-(void)requestFonts:(NSMutableURLRequest*)req sequence:(NSInteger)seq retry:(BOOL)retry{
 [req setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];
 req.HTTPBody=[NSJSONSerialization dataWithJSONObject:@{@"fn_index":@0,@"data":@[F(@"data:image/png;base64,%@",[imageData base64EncodedStringWithOptions:0])]} options:0 error:nil];
 [self note:@"正在连接识别服务，请稍候…"];
 pending=[NSURLSession.sharedSession dataTaskWithRequest:req completionHandler:^(NSData*data,NSURLResponse*r,NSError*e){
   NSArray*online=!e&&[(NSHTTPURLResponse*)r statusCode]==200&&data.length&&data.length<15000000?onlineRows(data):nil;
   dispatch_async(dispatch_get_main_queue(),^{
    if(seq!=self->uploadID)return;NSURLSessionDataTask*activeRequest=self->pending;self->pending=nil;
    NSInteger status=[r isKindOfClass:NSHTTPURLResponse.class]?[(NSHTTPURLResponse*)r statusCode]:0;
    if(!online.count&&retry&&(status==502||status==503||status==504||e.code==NSURLErrorNetworkConnectionLost||e.code==NSURLErrorSecureConnectionFailed||e.code==NSURLErrorCannotConnectToHost)){
      self->pending=activeRequest;
      [self note:@"识别服务暂时不可用，2 秒后重试一次…"];
      after(2,^{if(self->uploadID==seq){[self->pending cancel];[self requestFonts:req sequence:seq retry:NO];}});return;
    }
    if(!online.count){self->webError=self->remote.count?@"联网重试失败 · 保留上次候选":@"联网未返回候选 · 仍可用本机和扩展比对";[self mergeResults];[self note:e?F(@"%@ 可点扩展比对，样图不上传。",e.localizedDescription):status==200?@"服务没有给出字体名。可试试单行清晰文字或扩展比对。":F(@"识别服务返回 HTTP %ld，可稍后重新上传。",(long)status)];return;}
    self->remote=online;self->webError=nil;[self mergeResults];
    [self note:@"联网结果已更新。点「试排」在应用内用官网预览原文。"];
   });
 }];[self mergeResults];[pending resume];
}
@end
