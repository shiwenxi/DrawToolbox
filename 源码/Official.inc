#import <WebKit/WebKit.h>
// Use the vendor's public preview controls in a nonpersistent browser.
// No font files are extracted. Never send the source bitmap to these sites.
@interface OfficialPreview:NSObject<WKNavigationDelegate,NSWindowDelegate,WKDownloadDelegate>{
 @public NSPanel*sheet;WKWebView*web;NSTextField*query,*words,*feedback;NSSegmentedControl*vendor;
 NSArray*regions;NSUInteger regionIndex;WKDownload*active;NSURL*saving,*lastFile;NSButton*reveal;NSInteger visit;NSString*requested;
}
-(void)show:(NSString*)name text:(NSString*)text;
@end
@implementation OfficialPreview
-(void)windowWillClose:(NSNotification*)n{visit++;[web stopLoading];[web loadHTMLString:@"" baseURL:nil];}
-(void)show:(NSString*)name text:(NSString*)text{
 if(!sheet){
  sheet=[[NSPanel alloc]initWithContentRect:RECT(0,0,790,550) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
  sheet.title=@"绘图工具箱 · 官网试排";sheet.releasedWhenClosed=NO;sheet.delegate=self;sheet.level=NSFloatingWindowLevel;sheet.hidesOnDeactivate=NO;sheet.contentMinSize=NSMakeSize(735,365);
  Surface*v=[[Surface alloc]initWithFrame:RECT(0,0,790,550)];sheet.contentView=v;tone(v,bg,0);
  vendor=[NSSegmentedControl segmentedControlWithLabels:@[@"方正",@"华康·陆",@"华康·台",@"华康·日"] trackingMode:NSSegmentSwitchTrackingSelectOne target:self action:@selector(findFace:)];
  vendor.frame=RECT(10,12,254,30);[v addSubview:vendor];
  query=entry(v,RECT(268,12,169,30),@"",self,@selector(findFace:));query.placeholderString=@"官网字体名称";
  key(v,RECT(441,12,56,30),@"查找",nil,self,@selector(findFace:),cell,white);
  words=entry(v,RECT(501,12,153,30),@"",self,@selector(tryText:));words.placeholderString=@"输入试排文字";
  key(v,RECT(658,12,70,30),@"试排",nil,self,@selector(tryText:),mint,@"FFFFFF");
  reveal=key(v,RECT(628,45,100,25),@"查看文件",nil,self,@selector(revealFile:),cell,white);reveal.hidden=YES;feedback=label(v,@"",RECT(16,48,604,20),12,soft,.2);
  WKWebViewConfiguration*c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
  web=[[WKWebView alloc]initWithFrame:RECT(0,74,790,476) configuration:c];web.navigationDelegate=self;web.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;[v addSubview:web];[sheet center];
 }
 requested=name;name=[name componentsSeparatedByString:@" - "].firstObject;BOOL df=[name containsString:@"华康"]||[name containsString:@"華康"]||[name.uppercaseString hasPrefix:@"DF"]||[name hasPrefix:@"华综"];
 vendor.selectedSegment=df?1:0;
 NSString*q=[name stringByReplacingOccurrencesOfString:@"(?i)(\\s+|_|-)(Std|Pro|W[0-9]+|DemiBold|Regular|Semibold|Bold|Heavy|Light|Medium|GBK|DB[0-9]).*$" withString:@"" options:NSRegularExpressionSearch range:NSMakeRange(0,name.length)];
 query.stringValue=q.length?q:name;words.stringValue=text?:@"";
 sheet.title=F(@"绘图工具箱 · 官网试排 · %@",name);
 [APP activateIgnoringOtherApps:YES];[sheet makeKeyAndOrderFront:nil];[self findFace:nil];
}
-(void)findFace:(id)sender{
 if(!query.stringValue.length)return;
 NSString*raw=[query.stringValue componentsSeparatedByString:@" - "].firstObject;
 if(!sender)raw=[requested componentsSeparatedByString:@" - "].firstObject;
 NSString*n=raw.lowercaseString;
 BOOL jp=[n containsString:@"leigaso"]||[n containsString:@"麗雅宋"]||[n containsString:@"丽雅宋"]||[n containsString:@"jis"]||[n containsString:@"jpn"]||[n containsString:@"std"]||[n rangeOfString:@"[ぁ-ヿ]" options:NSRegularExpressionSearch].location!=NSNotFound;
 BOOL tw=[n containsString:@"華康"]||[n containsString:@"big5"]||[n containsString:@"-b5"]||[n containsString:@"tc"]||[n containsString:@"繁"];
 BOOL cn=[n containsString:@"华康"]||[n containsString:@"gb"]||[n containsString:@"sc"];
 BOOL df=[n containsString:@"leigaso"]||[n containsString:@"麗雅宋"]||[n containsString:@"丽雅宋"]||[n hasPrefix:@"df"]||[n containsString:@"华康"]||[n containsString:@"華康"]||[n hasPrefix:@"华综"];
 if(sender==vendor)regions=@[@(vendor.selectedSegment)];
 else if(!df&&(!sender||vendor.selectedSegment==0))regions=@[@0];
 else regions=jp||(!tw&&!cn)?@[@3,@2,@1]:tw?@[@2,@1,@3]:@[@1,@2,@3];
 regionIndex=0;
 if([n containsString:@"leigaso"]||[n containsString:@"丽雅宋"]||[n containsString:@"麗雅宋"])query.stringValue=@"麗雅宋";
 [self loadRegion];
}
-(void)loadRegion{
 NSInteger ticket=++visit;
 NSInteger site=[regions[regionIndex] integerValue];vendor.selectedSegment=site;
 NSString*base=@[@"https://www.foundertype.com/index.php/FindFont/searchtrack",@"https://www.dynacw.com.cn/search/search.aspx",@"https://www.dynacw.com.tw/search/search.aspx",@"https://www.dynacw.co.jp/search/search.aspx"][site];
 NSURLComponents*c=[NSURLComponents componentsWithString:base];
 c.queryItems=@[[NSURLQueryItem queryItemWithName:site?@"sk":@"keyword" value:query.stringValue]];
 if(site==3&&[query.stringValue isEqual:@"麗雅宋"]){
   c=[NSURLComponents componentsWithString:[requested.uppercaseString containsString:@"W9"]?@"https://dfo.dynacw.co.jp/fontlist/fontlist_detail.aspx?sid=1098":@"https://www.dynacw.co.jp/product/product_download_detail.aspx?fid=128"];
 }
 feedback.stringValue=F(@"正在查找 %@ · %@",query.stringValue,c.host);
 web.pageZoom=site?.72:.61;
 [web loadRequest:[NSURLRequest requestWithURL:c.URL cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:24]];
 after(7,^{if(ticket==self->visit&&self->sheet.visible)self->feedback.stringValue=@"官网仍在加载，如要求验证请在下方完成，也可手动切换地区。";});
}
-(BOOL)nextRegion{
 if(regionIndex+1>=regions.count)return NO;
 regionIndex++;[self loadRegion];return YES;
}
static BOOL officialURL(NSURL*u){
 if(![u.scheme.lowercaseString isEqual:@"https"])return NO;
 NSString*h=u.host.lowercaseString;
 for(NSString*d in @[@"foundertype.com",@"dynacw.com.cn",@"dynacw.com.tw",@"dynacw.co.jp"])
 if([h isEqual:d]||[h hasSuffix:[@"." stringByAppendingString:d]])return YES;
 return NO;
}
-(void)webView:(WKWebView*)v decidePolicyForNavigationAction:(WKNavigationAction*)a decisionHandler:(void(^)(WKNavigationActionPolicy))answer{
 NSURL*u=a.request.URL;
 if(a.targetFrame&&!a.targetFrame.mainFrame){answer([u.scheme isEqual:@"https"]||[u.scheme isEqual:@"about"]?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);return;}
 BOOL blob=[u.scheme isEqual:@"blob"]&&officialURL([NSURL URLWithString:[u.absoluteString substringFromIndex:5]]);
 if(!officialURL(u)&&!blob){answer(WKNavigationActionPolicyCancel);if(![u.scheme isEqual:@"about"])feedback.stringValue=@"该链接在官网范围外，未打开。";return;}
 if(a.shouldPerformDownload||blob){answer(WKNavigationActionPolicyDownload);return;}
 if(!a.targetFrame){answer(WKNavigationActionPolicyCancel);[v loadRequest:a.request];return;}
 answer(WKNavigationActionPolicyAllow);
}
-(void)webView:(WKWebView*)v decidePolicyForNavigationResponse:(WKNavigationResponse*)r decisionHandler:(void(^)(WKNavigationResponsePolicy))answer{
 NSHTTPURLResponse*h=[r.response isKindOfClass:NSHTTPURLResponse.class]?(id)r.response:nil;
 NSString*disposition=[h valueForHTTPHeaderField:@"Content-Disposition"].lowercaseString;
 BOOL file=[disposition hasPrefix:@"attachment"]||[r.response.MIMEType hasPrefix:@"font/"]||!r.canShowMIMEType;
 if(file&&officialURL(h.URL)&&h.statusCode>=200&&h.statusCode<300){answer(WKNavigationResponsePolicyDownload);return;}
 if(r.forMainFrame&&h.statusCode==404&&[self nextRegion]){answer(WKNavigationResponsePolicyCancel);return;}
 answer(WKNavigationResponsePolicyAllow);
}
-(void)startFile:(WKDownload*)d{
 if(active){[d cancel:nil];feedback.stringValue=@"请等当前下载完成后再试。";return;}
 active=d;d.delegate=self;feedback.stringValue=@"正在准备官网下载…";
}
-(void)webView:(WKWebView*)v navigationAction:(WKNavigationAction*)a didBecomeDownload:(WKDownload*)d{[self startFile:d];}
-(void)webView:(WKWebView*)v navigationResponse:(WKNavigationResponse*)r didBecomeDownload:(WKDownload*)d{[self startFile:d];}
-(void)chooseFile:(NSString*)name done:(void(^)(NSURL*))done{
 NSSavePanel*p=NSSavePanel.savePanel;p.nameFieldStringValue=name;p.title=@"保存官网下载文件";p.canCreateDirectories=YES;
 p.directoryURL=[NSFileManager.defaultManager URLsForDirectory:NSDownloadsDirectory inDomains:NSUserDomainMask].firstObject;
 [p beginSheetModalForWindow:sheet completionHandler:^(NSModalResponse result){done(result==NSModalResponseOK?p.URL:nil);}];
}
-(void)download:(WKDownload*)d decideDestinationUsingResponse:(NSURLResponse*)r suggestedFilename:(NSString*)name completionHandler:(void(^)(NSURL*))done{
 if([r.MIMEType.lowercaseString containsString:@"html"]||([r isKindOfClass:NSHTTPURLResponse.class]&&[(NSHTTPURLResponse*)r statusCode]>=400)){
  feedback.stringValue=@"官网未返回文件，请检查登录或授权。";active=nil;done(nil);return;
 }
 [self chooseFile:name.lastPathComponent.length?name.lastPathComponent:@"下载文件" done:^(NSURL*url){
  if(!url||[NSFileManager.defaultManager fileExistsAtPath:url.path]){
    self->active=nil;self->feedback.stringValue=url?@"已有同名文件，请重新下载并换个名称。":@"已取消下载。";done(nil);return;
  }
  self->saving=url;self->feedback.stringValue=F(@"正在下载 %@",url.lastPathComponent);done(url);
 }];
}
-(void)downloadDidFinish:(WKDownload*)d{
 if(d!=active)return;
 lastFile=saving;saving=nil;active=nil;reveal.hidden=NO;feedback.stringValue=F(@"下载完成 · %@，未自动安装。",lastFile.lastPathComponent);
}
-(void)revealFile:(id)sender{if(lastFile)[NSWorkspace.sharedWorkspace activateFileViewerSelectingURLs:@[lastFile]];}
-(void)download:(WKDownload*)d didFailWithError:(NSError*)e resumeData:(NSData*)data{
 if(d!=active)return;
 active=nil;saving=nil;feedback.stringValue=F(@"下载未完成 · %@",e.localizedDescription);
}
-(void)webView:(WKWebView*)v didFailProvisionalNavigation:(WKNavigation*)nav withError:(NSError*)err{
 if(err.code==NSURLErrorCancelled||([err.domain isEqual:@"WebKitErrorDomain"]&&err.code==102))return; if(![self nextRegion])feedback.stringValue=F(@"官网加载失败 · %@，可点查找重试。",err.localizedDescription);
}
-(void)webView:(WKWebView*)v didFailNavigation:(WKNavigation*)nav withError:(NSError*)err{[self webView:v didFailProvisionalNavigation:nav withError:err];}
-(void)webView:(WKWebView*)v didFinishNavigation:(WKNavigation*)nav{
 NSInteger ticket=++visit;after(.6,^{if(ticket==self->visit&&self->sheet.visible)[self tryText:nil];});
}
-(void)tryText:(id)sender{
 if(!sheet.visible||!officialURL(web.URL))return;
 NSInteger ticket=visit;
 NSString*script=@"const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));"
 "const norm=s=>s.toLowerCase().replace(/[\\s_.-]/g,'');"
 "if(/Just a moment|请稍候|請稍候|しばらくお待ち/i.test(document.title)||document.querySelector('#challenge-form'))return '官网要求浏览器验证，请在下方完成，或手动切换地区。';"
 "if(location.hostname==='dfo.dynacw.co.jp'&&location.pathname.endsWith('/fontlist_detail.aspx')){"
 "let t=all('input[type=text],textarea').find(i=>i.offsetWidth&&i.form&&!/search|keyword/i.test(i.name+i.id));"
 "if(!t||!txt)return '请在下方日本官网的试排框中输入文字。';"
 "let btn=all('input[type=button],input[type=submit],button').find(i=>/実行|試す|表示|シミュレーション/.test(i.value||i.innerText));"
 "t.value=Array.from(txt).slice(0,t.maxLength>0?t.maxLength:48).join('');t.dispatchEvent(new Event('input',{bubbles:true}));t.scrollIntoView({block:'center'});"
 "if(btn)btn.click();return '已带入试排文字，如未刷新请点官网「実行」。';}"
 "if(location.hostname.includes('dynacw')&&location.pathname.includes('/search/')){"
 "let cards=all('a.flowbox__fontcard');"
 "let a=cards.find(c=>norm(c.querySelector('.flowbox__fontfamily')?.innerText||'')===norm(q)||norm(c.querySelector('[data-fontname]')?.dataset.fontname||'')===norm(q));"
 "if(!a)a=cards.find(c=>norm(c.querySelector('[data-fontname]')?.dataset.fontname||'').replace(/w[0-9]+$/,'')===norm(q));if(!a&&!cards.length)return 'NO_REGION';"
 "if(a&&!manual){location.assign(a.href);return '正在打开华康字型页…'}"
 "return cards.length?'请在下方选择字型，打开后自动试排。':'华康未找到同名款，试试缩短名称或改用中文名。'}"
 "let fz=location.hostname.includes('foundertype');"
 "let input=fz?$('#ipText'):$('#mainproduct-01 .edit__text input')||$('input[name=detailFontPreview]');"
 "if(!input)return '此页面没有可用的试字框，请调整字体名再查找。';"
 "let links=all('a.nameLink'),link=links.find(a=>norm(a.textContent)===norm(full))||links.find(a=>norm(a.textContent)===norm(q));"
 "if(fz&&link?.href&&location.pathname.includes('/FindFont/')&&!manual){location.assign(link.href);return '正在打开方正字型页…'}"
 "let target=fz?(link||links[0]):$('#mainproduct-01');"
 "if(fz&&!target)return '方正未找到同名款，试试缩短名称后再查找。';"
 "if(!txt)return '请输入试排文字。';"
 "let limit=input.maxLength>0?input.maxLength:48, value=Array.from(txt).slice(0,limit).join('');"
 "if(target)window.scrollTo(0,Math.max(0,target.getBoundingClientRect().top+scrollY-145));"
 "if(fz){await new Promise(r=>setTimeout(r,800));$('#prompt span')?.click();}"
 "if(fz){input.focus({preventScroll:true});input.select();}if(!fz||!document.execCommand('insertText',false,value))input.value=value;for(let e of ['input','change'])input.dispatchEvent(new Event(e,{bubbles:true}));"
 "if(fz){for(let ev of ['keydown','keypress','keyup'])input.dispatchEvent(new KeyboardEvent(ev,{key:'Enter',code:'Enter',which:13,keyCode:13,bubbles:true}));await new Promise(r=>setTimeout(r,750));input.blur();}"
 "let submit=fz?$('#ipbtn'):input.parentElement.querySelector('label');if(submit)submit.click();"
 "await new Promise(resolve=>setTimeout(resolve,650));"
 "if(target)window.scrollTo(0,Math.max(0,target.getBoundingClientRect().top+scrollY-145));"
 "let ready=()=>all(fz?'.j_showfont':'#mainproduct-01 .showfont').some(p=>p.getClientRects().length&&(p.innerText||p.textContent).replace(/\\s/g,'').includes(value.replace(/\\s/g,'')));"
 "for(let t=0;t<38&&!ready();t++)await new Promise(r=>setTimeout(r,350));"
 "if(!ready())return '官网尚未显示原文，请点试排重试或在下方官网操作。';"
 "return (fz&&!link?'官网相关款，请核对字体名':'请对照官网标注的名称和字重')+(value!==txt?' · 官网限制，已截取前 '+limit+' 字':'')+' · '+location.hostname;";
 [web callAsyncJavaScript:script arguments:@{@"q":query.stringValue,@"txt":words.stringValue,@"full":requested,@"manual":@(sender!=nil)} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result,NSError*error){
  if(ticket!=self->visit)return;
  if([result isEqual:@"NO_REGION"]){if(![self nextRegion])self->feedback.stringValue=@"未找到同名字型，可尝试当地名称或手动切换地区。";return;}
  if([result isKindOfClass:NSString.class])self->feedback.stringValue=result;
  else if(error)self->feedback.stringValue=@"官网未完成自动试排，可在下方页面操作。";
 }];
}
@end
