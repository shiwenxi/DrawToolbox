// Public WebKit trial. Keep page scripts off, render in an isolated world,
// and retain only a bounded in-memory cache of samples, never webfont files.
@interface MKSample:NSImageView
@property(copy)NSString *article,*words,*ink,*identity;
@property(strong)NSTextField*placeholder;
@end
@implementation MKSample
-(void)show:(NSImage*)result{
 self.image=result;self.placeholder.hidden=result!=nil;
 if(!result)self.placeholder.stringValue=@"未载入 · 点预览重试";
}
@end
@interface MKRenderer:NSObject<WKNavigationDelegate>{
 WKWebView*web;NSString*script;NSCache*cache;NSMutableSet*running;
 NSInteger revision;BOOL ready;NSArray<MKSample*>*queue;
}
@end
@implementation MKRenderer
-(instancetype)init{
 if((self=[super init])){
  cache=[NSCache new];cache.countLimit=80;cache.totalCostLimit=24*1024*1024;
  running=[NSMutableSet set];
  script=[NSString stringWithContentsOfFile:[NSBundle.mainBundle pathForResource:@"MaokenSample" ofType:@"js"] encoding:4 error:NULL];
 }
 return self;
}
-(void)fail{
 for(MKSample*a in queue)if(!a.image)[a show:nil];
 ready=NO;web.navigationDelegate=nil;[web stopLoading];web=nil;[running removeAllObjects];queue=nil;
}
-(void)display:(NSArray*)requests{
 queue=requests;NSInteger ticket=++revision;
 if(!requests.count)return;
 after(.22,^{
  if(ticket!=self->revision)return;
  if(!self->web){
   WKWebViewConfiguration*c=[WKWebViewConfiguration new];
   c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
   c.defaultWebpagePreferences.allowsContentJavaScript=NO;
   WKWebView*w=[[WKWebView alloc]initWithFrame:RECT(0,0,640,450) configuration:c];
   self->web=w;w.navigationDelegate=self;
   [w loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"https://www.maoken.com/fonts-jiantizhongwen"]]];
   after(18,^{if(self->web==w&&!self->ready)[self fail];});
  }
  [self pump];
 });
}
-(void)pump{
 if(!ready||!script.length)return;
 for(MKSample*a in queue){
  if(a.image)continue;
  NSString*k=a.identity;
  NSImage*i=[cache objectForKey:k];
  if(i){[a show:i];continue;}
  if([running containsObject:k]||running.count>=3||a.placeholder.tag==1)continue;
  [running addObject:k];
  WKWebView*w=web;
  __block BOOL done=NO;
  void(^finish)(id)=^(id value){
   if(done||self->web!=w)return;
   done=YES;[self->running removeObject:k];
   NSImage*img=nil;
   if([value isKindOfClass:NSString.class]&&[value length]<4000000){
    NSData*data=[[NSData alloc]initWithBase64EncodedString:value options:0];
    if(data)img=[[NSImage alloc]initWithData:data];
   }
   if(img)[self->cache setObject:img forKey:k cost:(NSUInteger)(img.size.width*img.size.height*4)];
   for(MKSample*target in self->queue)if([target.identity isEqual:k]){
    target.placeholder.tag=1;[target show:img];
   }
   [self pump];
  };
  [w callAsyncJavaScript:script arguments:@{@"words":a.words,@"article":a.article,@"ink":a.ink} inFrame:nil inContentWorld:WKContentWorld.defaultClientWorld completionHandler:^(id v,NSError*e){if(e)NSLog(@"猫啃试排 %@ %@",a.article,e.userInfo[@"WKJavaScriptExceptionMessage"]);finish(v);}];
  after(16,^{finish(nil);});
 }
}
-(void)add:(MKSample*)view to:(NSMutableArray*)requests automatic:(BOOL)automatic{
 view.identity=F(@"%@:%@:%@",view.article,view.ink,view.words);
 NSImage*i=[cache objectForKey:view.identity];
 if(i)[view show:i];
 else if(automatic||[running containsObject:view.identity]){[requests addObject:view];view.placeholder.stringValue=@"载入字样…";}
}
-(void)webView:(WKWebView*)v didFinishNavigation:(WKNavigation*)n{
 if(![v.URL.host isEqual:@"www.maoken.com"]){[self fail];return;}
 ready=YES;[self pump];
}
-(void)webViewWebContentProcessDidTerminate:(WKWebView*)v{[self fail];}
-(void)webView:(WKWebView*)v didFailProvisionalNavigation:(WKNavigation*)n withError:(NSError*)e{[self fail];}
-(void)webView:(WKWebView*)v didFailNavigation:(WKNavigation*)n withError:(NSError*)e{[self fail];}
@end

// Keep the original site's own download, login and licence confirmations.
@interface MKDownloads:OfficialPreview{
 NSString*articleID;BOOL jump,freeMode;NSInteger cloudHops;NSURL*shareURL;NSButton*localFile;
}
@property(strong) NSURL*completedFont;
@property(copy) void(^onFile)(NSURL*);
-(void)open:(NSDictionary*)row download:(BOOL)download apply:(void(^)(NSURL*))block;
@end
@implementation MKDownloads
-(NSURL*)downloadFolder{return [NSFileManager.defaultManager URLsForDirectory:NSDownloadsDirectory inDomains:NSUserDomainMask].firstObject;}
-(void)chooseFile:(NSString*)name done:(void(^)(NSURL*))done{
 NSString*ext=name.pathExtension.lowercaseString;
 if(!freeMode&&!_onFile){[super chooseFile:name done:done];return;}
 if(![@[@"otf",@"ttf",@"zip",@"rar",@"7z"] containsObject:ext]){active=nil;feedback.stringValue=@"网盘返回的文件格式不支持，请选择其他网盘。";done(nil);return;}
 NSURL*dir=[self downloadFolder];
 NSURL*u=[dir URLByAppendingPathComponent:name.lastPathComponent];
 for(int i=2;[NSFileManager.defaultManager fileExistsAtPath:u.path]&&i<1000;i++)
  u=[dir URLByAppendingPathComponent:F(@"%@ (%d).%@",name.lastPathComponent.stringByDeletingPathExtension,i,ext)];
 done(u);
}
-(void)downloadDidFinish:(WKDownload*)d{
 if(d!=active)return;
 [super downloadDidFinish:d];
 jump=NO;self.completedFont=freeMode&&shareURL?lastFile:nil;
 void(^block)(NSURL*)=_onFile;
 if(block){feedback.stringValue=@"已下载，正在检查字体文件…";block(lastFile);}
}
-(void)pickLocal:(id)sender{
 if(active||!_onFile)return;
 NSOpenPanel*o=[NSOpenPanel openPanel];o.allowedContentTypes=@[[UTType typeWithFilenameExtension:@"ttf"],[UTType typeWithFilenameExtension:@"otf"],[UTType typeWithFilenameExtension:@"zip"]];
 o.directoryURL=[NSFileManager.defaultManager URLsForDirectory:NSDownloadsDirectory inDomains:NSUserDomainMask].firstObject;
 [o beginSheetModalForWindow:sheet completionHandler:^(NSModalResponse choice){
  if(choice==NSModalResponseOK&&self.onFile&&!self->active){self.completedFont=nil;self.onFile(o.URL);}
 }];
}
-(void)windowWillClose:(NSNotification*)n{jump=NO;_onFile=nil;[super windowWillClose:n];}
-(void)open:(NSDictionary*)row download:(BOOL)download apply:(void(^)(NSURL*))block{
 if(!sheet){
  sheet=[[NSPanel alloc]initWithContentRect:RECT(0,0,1080,680) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
  sheet.delegate=self;sheet.releasedWhenClosed=NO;sheet.level=NSFloatingWindowLevel;sheet.hidesOnDeactivate=NO;sheet.contentMinSize=NSMakeSize(700,400);
  Surface*v=[[Surface alloc]initWithFrame:RECT(0,0,1080,680)];sheet.contentView=v;tone(v,bg,0);
  key(v,RECT(12,9,60,28),@"返回",nil,self,@selector(back:),cell,white);
  key(v,RECT(78,9,90,28),@"免费重试",nil,self,@selector(direct:),mint,@"FFFFFF");
  key(v,RECT(175,9,91,28),@"其他网盘",nil,self,@selector(cloud:),cell,white);
  key(v,RECT(273,9,90,28),@"字体详情",nil,self,@selector(info:),cell,white);
  key(v,RECT(370,9,103,28),@"浏览器打开",nil,self,@selector(browser:),cell,white);
  reveal=key(v,RECT(480,9,100,28),@"查看文件",nil,self,@selector(revealFile:),cell,white);reveal.hidden=YES;
  localFile=key(v,RECT(587,9,100,28),@"选择本地包",nil,self,@selector(pickLocal:),cell,white);
  feedback=label(v,@"",RECT(15,42,666,22),12,soft,.1);
  WKWebViewConfiguration*c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.defaultDataStore;
  web=[[WKWebView alloc]initWithFrame:RECT(0,68,1080,612) configuration:c];web.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;web.navigationDelegate=self;
  [v addSubview:web];[sheet center];
 }
 [sheet makeKeyAndOrderFront:nil];if(active)return;
 self.completedFont=nil;lastFile=nil;localFile.hidden=!block;_onFile=block;articleID=row[@"article"];requested=row[@"name"];reveal.hidden=YES;
 if(download)[self direct:nil];else [self visitArticle:NO];
}
-(void)visitArticle:(BOOL)download{
 shareURL=nil;freeMode=NO;visit++;jump=download;feedback.stringValue=@"正在打开猫啃网…";
 [web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:F(@"https://www.maoken.com/freefonts/%@.html",articleID)]]];
}
-(void)back:(id)s{visit++;jump=NO;if(web.canGoBack)[web goBack];else [self visitArticle:NO];}
-(void)direct:(id)s{
 if(active)return;
 [self cloud:nil];jump=YES;
 feedback.stringValue=@"正在查找免费网盘，不消耗猫粮…";
}
-(void)cloud:(id)s{
 if(active)return;
 freeMode=YES;cloudHops=0;shareURL=nil;visit++;jump=NO;
 [web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:F(@"https://www.maoken.com/downloadfont?post_id=%@&target=0",articleID)]]];
}
-(void)info:(id)s{[self visitArticle:NO];}
-(void)browser:(id)s{if([web.URL.scheme isEqual:@"https"])[NSWorkspace.sharedWorkspace openURL:web.URL];}
-(void)webView:(WKWebView*)v didFinishNavigation:(WKNavigation*)nav{
 sheet.title=F(@"%@ · %@",requested,v.URL.host?:@"猫啃网");
 if(active)return;
 feedback.stringValue=freeMode?@"请选择免费网盘。如需验证，请在当前页面完成。":@"请核对字体授权，点「免费重试」从网盘下载。";
 if(!jump||!sheet.visible)return;
 NSInteger token=++visit;
 if(shareURL&&[v.URL.host isEqual:shareURL.host]&&[v.URL.path isEqual:shareURL.path]){
  feedback.stringValue=@"等待网盘普通下载，如有验证请先完成…";
  [self waitForFreeLink:token remaining:50];return;
 }
 if(![v.URL.absoluteString isEqual:F(@"https://www.maoken.com/downloadfont?post_id=%@&target=0",articleID)])return;
 NSString*js=@"Array.from(document.querySelectorAll('.downlinks__link a[href],a[name=downlink]:not([data-charge-link])'),a=>a.href)";
 [v evaluateJavaScript:js completionHandler:^(id links,NSError*e){
  if(token!=self->visit||!self->jump||self->active||![links isKindOfClass:NSArray.class])return;
  for(NSString*link in links){
   NSURL*u=[NSURL URLWithString:link];
   if(![u.scheme isEqual:@"https"]||u.user||u.password||u.port||![u.host hasSuffix:@".lanzouq.com"])continue;
   self->shareURL=u;self->feedback.stringValue=@"已找到蓝奏云，正在打开免费分享…";
   [v loadRequest:[NSURLRequest requestWithURL:u]];return;
  }
  self->jump=NO;self->feedback.stringValue=@"没有找到可直接下载的蓝奏云链接，请选择下方其他免费网盘。";
 }];
}
-(void)waitForFreeLink:(NSInteger)token remaining:(int)n{
 if(!jump||visit!=token||active||!sheet.visible)return;
 if(n<=0){jump=NO;feedback.stringValue=@"网盘未提供普通下载，请完成验证或点「其他网盘」。";return;}
 NSString*js=@"(()=>{const d=document.querySelector('iframe.ifr2')?.contentDocument;if(!d)return false;"
 "const a=Array.from(d.links).find(a=>a.offsetWidth&&a.innerText.trim()==='普通下载'&&a.protocol==='https:'&&a.hostname.endsWith('.lanrar.com')&&a.pathname.startsWith('/file/'));"
 "if(!a)return false;a.target='_top';a.click();return true})()";
 [web evaluateJavaScript:js completionHandler:^(id ok,NSError*error){
  if(token!=self->visit||!self->jump||self->active)return;
  if([ok boolValue]){self->jump=NO;self->feedback.stringValue=@"正在从免费网盘下载字体包…";return;}
  after(.4,^{[self waitForFreeLink:token remaining:n-1];});
 }];
}
-(void)webView:(WKWebView*)w decidePolicyForNavigationAction:(WKNavigationAction*)a decisionHandler:(void(^)(WKNavigationActionPolicy))reply{
 NSURL*u=a.request.URL;
 if(freeMode&&[u.host hasSuffix:@".lanrar.com"]&&++cloudHops>5){feedback.stringValue=@"网盘未返回文件，请选其他网盘。";reply(WKNavigationActionPolicyCancel);return;}
 if([u.scheme isEqual:@"blob"]&&[u.absoluteString hasPrefix:@"blob:https://"]){reply(WKNavigationActionPolicyDownload);return;}
 if(![u.scheme isEqual:@"https"]&&![u.scheme isEqual:@"about"]){reply(WKNavigationActionPolicyCancel);return;}
 if(a.shouldPerformDownload){reply(WKNavigationActionPolicyDownload);return;}
 if(!a.targetFrame){reply(WKNavigationActionPolicyCancel);[w loadRequest:a.request];return;}
 if(a.targetFrame.mainFrame&&u.host)sheet.title=F(@"%@ · %@",requested,u.host);
 reply(WKNavigationActionPolicyAllow);
}
-(void)webView:(WKWebView*)w decidePolicyForNavigationResponse:(WKNavigationResponse*)r decisionHandler:(void(^)(WKNavigationResponsePolicy))reply{
 NSHTTPURLResponse*h=[r.response isKindOfClass:NSHTTPURLResponse.class]?(id)r.response:nil;
 BOOL file=[[[h valueForHTTPHeaderField:@"Content-Disposition"]lowercaseString]hasPrefix:@"attachment"]||[h.MIMEType hasPrefix:@"font/"]||!r.canShowMIMEType;
 reply(file&&h.statusCode>=200&&h.statusCode<300?WKNavigationResponsePolicyDownload:WKNavigationResponsePolicyAllow);
}
-(void)webView:(WKWebView*)v didFailProvisionalNavigation:(WKNavigation*)nav withError:(NSError*)e{
 if(e.code!=NSURLErrorCancelled&&e.code!=102&&!active)feedback.stringValue=@"免费网盘加载失败，请点「其他网盘」选择备用链接。";
}
@end
