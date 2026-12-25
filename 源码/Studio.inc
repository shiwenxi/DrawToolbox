-(void)processPage:(id)sender{[self display:16];}
-(void)comparePage:(id)sender{[self display:17];}
-(void)inkPage:(id)sender{[self display:18];}
-(void)proofPage:(id)sender{[self display:19];}
-(void)studioCall:(NSString*)fn args:(NSArray*)args{
 [studio callAsyncJavaScript:F(@"%@(...args)",fn) arguments:@{@"args":args} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id v,NSError*e){if(e)NSLog(@"Studio %@ %@",fn,e.localizedDescription);}];
}
-(void)studioNote:(NSString*)s{[self message:s];[self studioCall:@"note" args:@[s]];}
-(void)syncStudio{
 if(!studioReady)return;studioKind=hostKind;
 [self studioCall:@"enter" args:@[@(mode),@(hostKind),themeSlots[skinID]]];
}
-(void)openStudio{
 if(studio){if(!studio.loading)[self syncStudio];return;}
 WKWebViewConfiguration*c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
 [c.userContentController addScriptMessageHandler:self name:@"studio"];
 studio=[[PanelWebView alloc]initWithFrame:RECT(0,H,W,620) configuration:c];[rootView addSubview:studio];
 [studio loadHTMLString:[NSString stringWithContentsOfFile:[NSBundle.mainBundle pathForResource:@"Studio" ofType:@"html"] encoding:4 error:nil] baseURL:nil];
}
-(void)processQR:(NSData*)data text:(NSString*)text{[self processQR:data text:text high:NO];}
-(void)processQR:(NSData*)data text:(NSString*)text high:(BOOL)high{
 NSUInteger ticket=++qrTicket;
 [self studioCall:@"qrPending" args:@[]];
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
  NSDictionary*r=qrProcess(data,text,high);
  dispatch_async(dispatch_get_main_queue(),^{
   if(self->mode==20&&self->qrTicket==ticket)[self studioCall:@"showQR" args:@[r?:@{@"error":data?@"未能准确还原，请换一张只含一个清晰二维码的正面图片。":@"生成或回扫失败，请缩短内容重试。"}]];
  });
 });
}
-(void)exportQR:(NSDictionary*)m{
 NSString*k=m[@"kind"],*bits=m[@"bits"];NSData*d=studioBytes(m[@"png"]);
 if(!d.length)return;
 if([k isEqual:@"copy"]){
  NSPasteboard*p=NSPasteboard.generalPasteboard;[p clearContents];[p setData:d forType:NSPasteboardTypePNG];[self studioNote:@"已复制二维码图片"];return;
 }
 BOOL svg=[k isEqual:@"svg"];
 if(svg){d=[m[@"svg"] dataUsingEncoding:4];if(!d.length)return;}
 NSSavePanel*p=NSSavePanel.savePanel;p.nameFieldStringValue=svg?@"二维码.svg":@"二维码.png";
 [p beginSheetModalForWindow:panel completionHandler:^(NSModalResponse r){if(r==NSModalResponseOK)[self studioNote:[d writeToURL:p.URL atomically:YES]?@"已保存二维码":@"保存失败"];}];
}
-(void)studioImage:(NSImage*)im key:(NSString*)key name:(NSString*)name{
 NSInteger w=0,h=0;NSData*d=studioThumb(im,[key isEqual:@"logo"]?1000:[key isEqual:@"mask"]?1600:2200,&w,&h);
 if(!d){[self studioNote:@"无法读取图像，试试 PDF、PNG 或复制选区。"];return;}
 if([key isEqual:@"qr"]){[self processQR:d text:nil];return;}
 [self studioCall:@"receive" args:@[key,studioURL(d),name,@(w),@(h)]];
}
-(NSString*)runPress:(NSDictionary*)args{
 NSString*src=[readJS(resource(@"PressAdobe")) stringByReplacingOccurrencesOfString:@"__PRESS__" withString:studioJSON(args)];
 if(!src.length||!hostApp)return @"未找到绘图脚本或目标软件";
 NSString*program=F(@"with timeout of %d seconds\ntell application \"%@\" to do javascript \"%@\"\nend timeout",[args[@"auto"]boolValue]?3:120,escaped(hostApp.bundleURL.path),escaped(src));
 NSDictionary*err=nil;NSString*reply=[[[NSAppleScript alloc]initWithSource:program]executeAndReturnError:&err].stringValue;
 return reply?:err[@"NSAppleScriptErrorMessage"]?:@"软件未返回结果";
}
-(void)spot:(NSDictionary*)m{
 if(hostKind!=3||!hostApp||mode!=18||busy){[self studioNote:@"请切换至 Photoshop 并等待当前操作完成"];return;}
 int pid=hostApp.processIdentifier;busy=YES;
 NSString*file=[NSTemporaryDirectory() stringByAppendingPathComponent:F(@"DB-%@.png",NSUUID.UUID.UUIDString)];
 NSString*r=[[self runPress:@{@"ps":@YES,@"action":@"capture",@"path":file}] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
 if(![r hasPrefix:@"SOURCE:"]){busy=NO;[NSFileManager.defaultManager removeItemAtPath:file error:nil];[self studioNote:r];return;}
 NSArray*source=[r componentsSeparatedByString:@":"];
 NSCharacterSet*nonDigits=[NSCharacterSet characterSetWithCharactersInString:@"0123456789"].invertedSet;
 BOOL (^validNumber)(NSString*)=^BOOL(NSString*v){return v.length&&v.length<=18&&![v hasPrefix:@"0"]&&[v rangeOfCharacterFromSet:nonDigits].location==NSNotFound;};
 if(source.count!=4||!validNumber(source[1])||!validNumber(source[2])||!validNumber(source[3])){
  busy=NO;[NSFileManager.defaultManager removeItemAtPath:file error:nil];[self studioNote:@"未能确认原稿文档 ID 或画布尺寸，请重新生成"];return;
 }
 NSString*sourceID=source[1];
 long long sourceW=[source[2] longLongValue],sourceH=[source[3] longLongValue];
 if(sourceW<1||sourceH<1||sourceW>85000000/sourceH){busy=NO;[NSFileManager.defaultManager removeItemAtPath:file error:nil];[self studioNote:@"原稿像素尺寸无效或过大，请重新生成"];return;}
 NSString*kind=m[@"kind"],*channel=[kind isEqual:@"oil"]?@"W2":@"W1";
 int black=[kind isEqual:@"solo"]?[m[@"black"] intValue]:-1,grow=[m[@"grow"] intValue];
 [self message:@"正在计算全分辨率覆盖区域…"];
 dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
  NSDictionary*d=pressPNG(file,black,grow);
  dispatch_async(dispatch_get_main_queue(),^{
   self->busy=NO;[self route:nil];
   if(!d)[self studioNote:@"图像为空或无法计算，请检查透明图层与扩缩边。"];
   else if(pid!=self->hostApp.processIdentifier||self->mode!=18)[self message:@"已切换目标，未写入专色通道。"];
   else if([d[@"pw"] longLongValue]!=sourceW||[d[@"ph"] longLongValue]!=sourceH)[self studioNote:F(@"遮罩尺寸 %@×%@ px 与原稿 %lld×%lld px 不一致，未生成。",d[@"pw"],d[@"ph"],sourceW,sourceH)];
   else{
    NSString*summary=F(@"%@ · 覆盖 %.2f%% · 深色表示有墨",channel,[d[@"percent"]doubleValue]);
    [self studioImage:[[NSImage alloc]initWithContentsOfFile:file] key:@"mask" name:summary];
    if([m[@"preview"]boolValue])[self message:summary];
    else if(![d[@"percent"]doubleValue])[self studioNote:@"覆盖为空，未写入通道。"];
    else{
     self->busy=YES;NSString*result=[self runPress:@{@"ps":@YES,@"action":@"channel",@"path":file,@"channel":channel,@"solo":@([kind isEqual:@"solo"]),@"pw":d[@"pw"],@"ph":d[@"ph"],@"sourceID":sourceID,@"sourceW":@(sourceW),@"sourceH":@(sourceH)}];
     self->busy=NO;[self studioNote:result];
    }
   }
   [NSFileManager.defaultManager removeItemAtPath:file error:nil];
  });
 });
}
// New documents carry compressed UTF-8 data. A bare UUID is the legacy, read-only format.
// Corel can append a NUL, a line break or a text direction marker to copied text.
-(NSString*)proofKey:(NSString*)raw{
 NSMutableCharacterSet*skip=NSCharacterSet.whitespaceAndNewlineCharacterSet.mutableCopy;
 [skip formUnionWithCharacterSet:NSCharacterSet.controlCharacterSet];
 [skip addCharactersInString:@"\uFEFF\u200B\u200E\u200F"];
 return [raw stringByTrimmingCharactersInSet:skip];
}
-(NSString*)proofData:(NSString*)raw{
 NSString*key=[self proofKey:raw];
 if(![key hasPrefix:@"DBPROOF:"])return nil;
 NSArray*parts=[key componentsSeparatedByString:@":"];
 NSString*uid=[self proofKey:parts[1]];
 if(!uid.length)return nil;
 if(parts.count==3&&[parts[2] hasPrefix:@"Z1"]){
  NSString*b64=[parts[2] substringFromIndex:2];
  if(b64.length>5500000)return nil;
  NSData*bytes=[[NSData alloc]initWithBase64EncodedString:b64 options:0];
  if(bytes.length&&bytes.length<=4000000){
   NSData*data=[bytes decompressedDataUsingAlgorithm:NSDataCompressionAlgorithmZlib error:nil];
   if(data.length)return [[NSString alloc]initWithData:data encoding:NSUTF8StringEncoding];
  }
 }
 NSString*legacy=[PREF stringForKey:F(@"DBPROOF:%@",uid)];
 if(!legacy){
  NSUUID*uuid=[[NSUUID alloc]initWithUUIDString:uid];
  if(uuid)legacy=[PREF stringForKey:F(@"DBPROOF:%@",uuid.UUIDString)];
 }
 return legacy;
}
-(void)loadProofRecord:(NSString*)raw{
 NSString*key=[self proofKey:raw],*s=[self proofData:key];
 if(s){[self studioCall:@"imported" args:@[s,@YES]];return;}
 [self studioNote:@"找到了确认单图层，但未找到可用的内嵌数据或旧版记录，原单未改动。"];
}
-(void)waitProof:(NSInteger)change tries:(int)n{
 if(mode!=19)return;
 NSPasteboard*p=NSPasteboard.generalPasteboard;
 if(change!=p.changeCount){
  NSString*s=[self proofKey:[p stringForType:NSPasteboardTypeString]];
  if([s hasPrefix:@"DBPROOF:"]){[self loadProofRecord:s];return;}
 }
 if(n>0)after(.14,^{[self waitProof:change tries:n-1];});else [self message:@"未收到信息栏记录。"];
}
-(void)pressHost:(NSDictionary*)m{
 if(busy||!hostApp){[self studioNote:@"请先打开目标设计软件并等待当前操作完成。"];return;}
 if(m[@"targetHost"]&&[m[@"targetHost"] intValue]!=hostKind){[self studioNote:@"目标软件已切换，请核对文档后重试"];return;}
 NSString*a=m[@"action"];BOOL mark=[a isEqual:@"mark"];
 if(![@[@"mark",@"clearMarks",@"create",@"read",@"update",@"remove",@"relink",@"artMeta",@"qr"]containsObject:a])return;
 NSMutableDictionary*o=m.mutableCopy;NSString*uid=m[@"artID"]?:NSUUID.UUID.UUIDString;o[@"id"]=uid;o[@"ps"]=@(hostKind==3);
 NSString*file=[NSTemporaryDirectory() stringByAppendingPathComponent:F(@"DB-%@.png",uid)];
 if([a isEqual:@"qr"]){
  if(mode!=20||[m[@"size"] doubleValue]<5||[m[@"size"] doubleValue]>500)return;
  BOOL vector=[m[@"vector"]boolValue];
  if(hostKind==1&&!vector){NSMutableDictionary*payload=m.mutableCopy;payload[@"image"]=m[@"png"];m=payload;}
  if(hostKind==3||(hostKind==2&&!vector)){
   if(vector)file=[[file stringByDeletingPathExtension]stringByAppendingPathExtension:@"svg"];
   NSData*d=vector?[m[@"svg"]dataUsingEncoding:4]:studioBytes(m[@"png"]);
   if(!d.length||![d writeToFile:file atomically:YES]){[self studioNote:@"二维码暂存失败"];return;}
   o[@"path"]=file;
  }
  [o removeObjectsForKeys:@[@"png",@"svg"]];if(!vector||hostKind==3)[o removeObjectForKey:@"bits"];
 }
 if(m[@"template"]){
  NSData*raw=[m[@"template"] dataUsingEncoding:NSUTF8StringEncoding];
  NSData*packed=[raw compressedDataUsingAlgorithm:NSDataCompressionAlgorithmZlib error:nil];
  if(!packed.length||packed.length>4000000){[self studioNote:@"确认单资料过大，请缩小标志图片。"];return;}
  o[@"record"]=[@"Z1" stringByAppendingString:[packed base64EncodedStringWithOptions:0]];
  NSData*d=studioBytes(hostKind==3?m[@"png"]:m[@"image"]);
  if(hostKind!=1&&(hostKind==3||[m[@"image"] length])&&(!d.length||![d writeToFile:file atomically:YES])){[self studioNote:@"暂存图像失败"];return;}
  o[@"path"]=file;o[@"logoPath"]=file;
  if([o[@"family"] length]&&![o[@"family"] isEqual:@"PingFang SC"]){
   NSFont*f=[NSFont fontWithName:o[@"family"] size:14]?:[NSFontManager.sharedFontManager fontWithFamily:o[@"family"] traits:0 weight:5 size:14];
   if(f){o[@"fontPS"]=f.fontName;o[@"fontBold"]=[NSFontManager.sharedFontManager convertFont:f toHaveTrait:NSBoldFontMask].fontName?:f.fontName;}
  }
  [o removeObjectsForKeys:@[@"template",@"png",@"image"]];
 }
 if(hostKind==1){

  NSString*s=studioJSON(o);NSMutableString*cmd=[NSMutableString stringWithString:([m[@"auto"] boolValue]?@"CDRBOX1:press:auto:":@"CDRBOX1:press:")];
  for(NSUInteger i=0;i<s.length;i++)[cmd appendFormat:@"%04X",[s characterAtIndex:i]];
  if(cmd.length>240000){[self studioNote:@"确认单数据过大，请缩小公司标志图片后重试。原单已保留。"];return;}
  if(restoreLogoClipboard){restoreLogoClipboard();restoreLogoClipboard=nil;}
  if([m[@"image"] length]){
   NSImage*image=[[NSImage alloc]initWithData:studioBytes(m[@"image"])];
   if(!image.valid){[self studioNote:@"标志图片无法读取"];return;}
   NSPasteboard*pb=NSPasteboard.generalPasteboard;
   NSInteger prior=pb.changeCount;
   NSMutableArray*saved=[NSMutableArray array];
   for(NSPasteboardItem*item in pb.pasteboardItems){
    NSPasteboardItem*copy=[NSPasteboardItem new];
    for(NSString*type in item.types){NSData*data=[item dataForType:type];if(data)[copy setData:data forType:type];}
    if(copy.types.count)[saved addObject:copy];
   }
   if(prior!=pb.changeCount){[self studioNote:@"剪贴板正在使用，请重试"];return;}
   [pb clearContents];BOOL ok=[pb writeObjects:@[image]];NSInteger stamp=pb.changeCount;
   restoreLogoClipboard=^{
    if(pb.changeCount==stamp){[pb clearContents];if(saved.count)[pb writeObjects:saved];}
   };
   if(!ok){restoreLogoClipboard();restoreLogoClipboard=nil;[self studioNote:@"无法传递标志图片"];return;}
   void (^restore)(void)=restoreLogoClipboard;
   after(readyKey&&![choice() isEqual:@"手动"]?3:45,^{
    if(self->restoreLogoClipboard==restore){restore();self->restoreLogoClipboard=nil;}
   });
  }
  NSInteger old=NSPasteboard.generalPasteboard.changeCount;
  [self execute:cmd];
  if((o[@"record"]||[a isEqual:@"qr"])&&readyKey&&![choice() isEqual:@"手动"]){
   after(5,^{
    NSString*path=pathJS(),*original=[readJS(resource(@"EnginePress")) stringByReplacingOccurrencesOfString:@"__TOOL_REQUEST__" withString:cmd];
    if([readJS(path) isEqual:original])installedError(@"CDRBOX1:press:idle");
   });
  }
  if([a isEqual:@"read"]&&![m[@"merge"]boolValue])[self waitProof:old tries:80];
  if([a isEqual:@"clearMarks"]&&busy){[PREF setBool:NO forKey:@"leader461.1"];[self studioCall:@"marked" args:@[@""]];}
  if(mark&&busy){[PREF setBool:YES forKey:@"leader461.1"];[self studioCall:@"marked" args:@[m[@"label"]]];}
 }else{
  busy=YES;NSString*r=[self runPress:o];busy=NO;
  if([r hasPrefix:@"DBPROOF:"])[self loadProofRecord:r];else [self studioNote:r];
  if([a isEqual:@"clearMarks"]&&[r hasPrefix:@"已清除"])[self studioCall:@"marked" args:@[@""]];
  if([r hasPrefix:@"已标注"]||[a isEqual:@"relink"])[PREF setBool:YES forKey:F(@"leader461.%ld",(long)hostKind)];
  if([r hasPrefix:@"已标注"])[self studioCall:@"marked" args:@[m[@"label"]]];
  [NSFileManager.defaultManager removeItemAtPath:file error:nil];
 }
}
-(void)artError:(NSString*)reason{
 fetchingArt=NO;[self studioCall:@"artFailed" args:@[reason?:@"未能读取设计稿"]];
}
-(void)finishArt:(NSDictionary*)info{
 if(![info[@"colors"] isKindOfClass:NSString.class]||![info[@"name"] isKindOfClass:NSString.class]||![info[@"tags"] isKindOfClass:NSArray.class]){
  [self artError:@"无法解析稿件信息"];return;
 }
 NSMutableArray*rows=[NSMutableArray array];
 for(NSString*line in [info[@"colors"] componentsSeparatedByString:@";"]){
  if(!line.length)continue;
  NSArray*r=[line componentsSeparatedByString:@","];
  if(r.count!=4){[self artError:@"颜色数据不完整"];return;}
  [rows addObject:r];
 }
 [rows sortUsingComparator:^NSComparisonResult(NSArray*a,NSArray*b){
  NSInteger x=[a[2] integerValue]+[a[3] integerValue],y=[b[2] integerValue]+[b[3] integerValue];
  return [@(y) compare:@(x)];
 }];
 NSMutableArray*items=[NSMutableArray array];
 for(NSArray*r in rows){
  Ink4 v={0};if(!readInk(r[1],&v))continue;
  NSString*hex=proofHex(pressSpace?:NSColorSpace.genericCMYKColorSpace,v);
  [items addObject:@{@"hex":hex?:@"000000",@"ink":@[@(v.c),@(v.m),@(v.y),@(v.k)],@"label":r[0]}];
 }
 NSMutableDictionary*result=info.mutableCopy;result[@"inks"]=items;[result removeObjectForKey:@"colors"];
 fetchingArt=NO;[self studioCall:@"currentArt" args:@[result]];
}
-(void)resumeProof:(NSString*)raw ticket:(NSString*)ticket{
 NSString*key=[self proofKey:raw];
 NSString*data=[self proofData:key];
 if(!data){[self artError:@"找不到原确认单记录，未覆盖。请确认当前文档或使用一键生成。"];return;}
 fetchingArt=NO;
 [self studioCall:@"resumeUpdate" args:@[ticket,[key componentsSeparatedByString:@":"][1],data]];
}
-(void)watchArt:(NSDictionary*)task tries:(int)n{
 NSPasteboard*pb=NSPasteboard.generalPasteboard;
 NSInteger stamp=pb.changeCount;

 if(stamp!=[task[@"change"] integerValue]){
  NSString*prefix=F(@"DBART%@:",task[@"id"]);
  NSString*message=[pb stringForType:NSPasteboardTypeString];
  if(task[@"ticket"])message=[self proofKey:message];
  if(task[@"ticket"]&&[message hasPrefix:@"DBPROOF:"]){
   [self restoreArt:task stamp:stamp];
   if(mode!=19||hostKind!=1||hostApp.processIdentifier!=[task[@"pid"] intValue]){[self artError:@"已切换目标，未更新"];return;}
   if([task[@"ticket"] isEqual:@"open"]){fetchingArt=NO;[self loadProofRecord:message];return;}
   after(.3,^{[self resumeProof:message ticket:task[@"ticket"]];});return;
  }
  if([message hasPrefix:prefix]){
   NSRange end=[message rangeOfString:@"}" options:NSBackwardsSearch];
   if(end.location==NSNotFound){[self restoreArt:task stamp:stamp];[self artError:@"设计稿信息不完整"];return;}
   NSData*data=[[message substringWithRange:NSMakeRange(prefix.length,NSMaxRange(end)-prefix.length)]dataUsingEncoding:4];
   NSDictionary*meta=[NSJSONSerialization JSONObjectWithData:data options:0 error:nil];
   [self restoreArt:task stamp:stamp];
   if(![meta isKindOfClass:NSDictionary.class]){[self artError:@"读取选区失败"];return;}
   if(meta[@"error"]){[self artError:meta[@"error"]];return;}
   if(mode!=19||hostKind!=1||hostApp.processIdentifier!=[task[@"pid"] intValue]){[self artError:@"操作已切换，请重新读取"];return;}
   [self finishArt:meta];return;
  }
 }
 if(n>0){after(.10,^{[self watchArt:task tries:n-1];});return;}

 [self artError:@"读取超时，请检查 CDR 脚本快捷键和所选对象"];
}
-(void)restoreArt:(NSDictionary*)task stamp:(NSInteger)stamp{
 NSPasteboard*p=NSPasteboard.generalPasteboard;
 if(p.changeCount!=stamp)return;
 [p clearContents];if([task[@"backup"] count])[p writeObjects:task[@"backup"]];
}
-(void)readCurrentArt:(NSString*)ticket{
 [self route:nil];
 if(!hostApp||busy||fetchingArt||mode!=19){[self artError:@"请先打开目标文档，等待当前操作完成"];return;}
 fetchingArt=YES;
 if(hostKind==1){
  if(!readyKey||[choice() isEqual:@"手动"]||!CGPreflightPostEventAccess()){[self artError:@"请先在设置中启用 CDR 自动运行脚本"];return;}
  if(restoreLogoClipboard){restoreLogoClipboard();restoreLogoClipboard=nil;}
  NSPasteboard*p=NSPasteboard.generalPasteboard;
  NSInteger old=p.changeCount;NSMutableArray*saved=[NSMutableArray array];
  for(NSPasteboardItem*i in p.pasteboardItems){
   NSPasteboardItem*c=[NSPasteboardItem new];
   for(NSString*type in i.types){NSData*d=[i dataForType:type];if(d)[c setData:d forType:type];}
   if(c.types.count)[saved addObject:c];
  }
  if(p.changeCount!=old){[self artError:@"剪贴板正在使用，请重试"];return;}
  NSString*uid=NSUUID.UUID.UUIDString;
  [self pressHost:@{@"action":ticket?@"read":@"artMeta",@"artID":uid,@"merge":@(ticket!=nil)}];
  NSMutableDictionary*task=[@{@"change":@(old),@"backup":saved,@"id":uid,@"pid":@(hostApp.processIdentifier)} mutableCopy];
  if(ticket)task[@"ticket"]=ticket;
  [self watchArt:task tries:120];return;
 }
 busy=YES;NSString*r=[self runPress:@{@"ps":@(hostKind==3),@"action":ticket?@"read":@"artMeta"}];busy=NO;
 if(ticket){[self resumeProof:r ticket:ticket];return;}
 NSArray*fields=[r componentsSeparatedByString:@":"];
 if(fields.count==6&&[fields[0] isEqual:@"DBART"]){
  NSMutableArray*tags=[NSMutableArray array];
  for(NSString*s in [fields[4] componentsSeparatedByString:@","])if(s.length)[tags addObject:s.stringByRemovingPercentEncoding?:s];
  [self finishArt:@{@"name":[fields[1] stringByRemovingPercentEncoding]?:fields[1],@"w":@([fields[2] doubleValue]),@"h":@([fields[3] doubleValue]),@"tags":tags,@"colors":fields[5]}];
 }else [self artError:r];
}

-(void)studioMessage:(id)value{
 if(![value isKindOfClass:NSDictionary.class])return;
 NSDictionary*m=value;NSString*op=m[@"op"];
 if([op isEqual:@"proofText"]){
  NSData*png=proofTextImage(m);
  [self studioCall:@"receiveText" args:@[m[@"ticket"],studioURL(png)]];return;
 }
 if([op isEqual:@"ready"]){
  studioReady=YES;NSData*d=[NSData dataWithContentsOfFile:[NSBundle.mainBundle pathForResource:@"LongTai" ofType:@"png"]];
  [self studioCall:@"boot" args:@[[PREF stringForKey:@"studio460"]?:@"",studioURL(d),[NSFontManager.sharedFontManager.availableFontFamilies sortedArrayUsingSelector:@selector(localizedStandardCompare:)]]];[self syncStudio];return;
 }
 if([op isEqual:@"save"]){[PREF setObject:m[@"data"] forKey:@"studio460"];return;}
 if(mode<16)return;
 if(mode==20&&[op isEqual:@"qrRead"]){
  [self route:nil];if(!hostApp||hostKind!=[m[@"targetHost"]intValue]||busy||setupTask){[self studioNote:@"请确认当前软件和选中对象"];return;}
  [self studioCall:@"qrPending" args:@[]];[self scanBarcode:nil];return;
 }
 if(mode==20&&[op isEqual:@"verifyQR"]){
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
   CIImage*im=[CIImage imageWithData:studioBytes(m[@"png"])];
   BOOL ok=im&&[qrScan(im).payloadStringValue isEqual:m[@"text"]];
   dispatch_async(dispatch_get_main_queue(),^{[self studioCall:@"verifiedQR" args:@[m[@"ticket"],@(ok)]];});
  });return;
 }
 if(mode==20&&[op isEqual:@"qrMake"]){[self processQR:nil text:m[@"text"] high:[m[@"wechat"]boolValue]];return;}
 if(mode==20&&[op isEqual:@"qrCancel"]){qrTicket++;return;}
 if(mode==20&&[op isEqual:@"qrOut"]){[self exportQR:m];return;}
 if([op isEqual:@"currentArt"]){[self readCurrentArt:nil];return;}
 if([op isEqual:@"restoreProof"]){[self readCurrentArt:m[@"ticket"]];return;}
 if([op isEqual:@"host"]||[op isEqual:@"spot"]){
  [self route:nil];if([op isEqual:@"host"]&&[m[@"action"] isEqual:@"read"]&&hostKind==1&&readyKey&&![choice() isEqual:@"手动"]&&CGPreflightPostEventAccess()){[self readCurrentArt:@"open"];return;}if([op isEqual:@"host"])[self pressHost:m];else [self spot:m];return;
 }
 if([op isEqual:@"inks"]){
  if(!auditRows.count){[self studioNote:@"请先在配色 → 统计中扫描当前稿件。"];return;}
  NSMutableArray*items=[NSMutableArray array];
  for(NSArray*r in auditRows){
   Ink4 v={0};if(!readInk(r[1],&v))continue;
   NSString*hex=proofHex(pressSpace?:NSColorSpace.genericCMYKColorSpace,v);
   [items addObject:@{@"hex":hex?:@"000000",@"ink":@[@(v.c),@(v.m),@(v.y),@(v.k)],@"label":r[0]}];
  }
  if(items.count)[self studioCall:@"loadSwatches" args:@[items]];
  else [self studioNote:@"没有可用的统计色。"];return;
 }
 if([op isEqual:@"board"]){
  if(!board){[self studioNote:@"请先计算拼板方案。"];return;}
  [board evaluateJavaScript:@"(()=>{let a=plans[index];if(!a)return null;let c=items.map(()=>0);for(let [i,x,y,u,v]of a.blocks)c[i]+=u*v;return {'铁皮规格':s.w/1000+' × '+s.h/1000+' mm','拼板套数':a.n+' 套','咬口方向':$('edge').value,'零件数量':c.map((n,i)=>String.fromCharCode(65+i)+' × '+n).join('、')}})()" completionHandler:^(id r,NSError*e){[self studioCall:@"boardData" args:@[r?:NSNull.null]];}];return;
 }
 if([op isEqual:@"active"]){
  [self route:nil];if(!hostApp||busy||hostKind==1){[self studioNote:@"CDR 请复制图形后点粘贴，或载入导出的 PDF。"];return;}
  NSString*file=[NSTemporaryDirectory() stringByAppendingPathComponent:F(@"DB-%@.png",NSUUID.UUID.UUIDString)];
  busy=YES;NSString*r=[self runPress:@{@"ps":@(hostKind==3),@"action":@"snapshot",@"path":file}];busy=NO;
  if([r hasPrefix:@"ART:"])[self studioImage:[[NSImage alloc]initWithContentsOfFile:file] key:m[@"to"] name:[r substringFromIndex:4]];else [self studioNote:r];
  [NSFileManager.defaultManager removeItemAtPath:file error:nil];return;
 }
 if([op isEqual:@"paste"]){
  NSPasteboard*pb=NSPasteboard.generalPasteboard;
  NSData*pdf=[pb dataForType:NSPasteboardTypePDF];
  NSImage*im=pdf.length?[[NSImage alloc]initWithData:pdf]:nil;
  if(!im)im=[[NSImage alloc]initWithPasteboard:pb];
  if(!im){[self studioNote:@"剪贴板无可用图片。请在 CDR 复制图形，或用「载入客户稿」打开导出的 PDF。"];return;}
  [self studioImage:im key:m[@"to"] name:@"剪贴板"];return;}
 if([op isEqual:@"pick"]||[op isEqual:@"import"]){
  NSOpenPanel*p=NSOpenPanel.openPanel;BOOL imp=[op isEqual:@"import"];
  if(imp)p.allowedContentTypes=@[UTTypeJSON];
  [p beginSheetModalForWindow:panel completionHandler:^(NSModalResponse result){
   if(result!=NSModalResponseOK)return;
   if(imp){NSString*s=[NSString stringWithContentsOfURL:p.URL encoding:4 error:nil];[self studioCall:@"imported" args:@[s?:@""]];return;}
   NSImage*im=[[NSImage alloc]initWithContentsOfURL:p.URL];
   if(!im&&[p.URL.pathExtension.lowercaseString isEqual:@"ai"]){NSPDFImageRep*r=[NSPDFImageRep imageRepWithData:[NSData dataWithContentsOfURL:p.URL]];if(r){im=[[NSImage alloc]initWithSize:r.size];[im addRepresentation:r];}}
   [self studioImage:im key:m[@"to"] name:p.URL.lastPathComponent];
  }];return;
 }
 if([op isEqual:@"pdf"]||[op isEqual:@"export"]){
  BOOL pdf=[op isEqual:@"pdf"];NSData*data=pdf?pressPDF(m):[m[@"data"]dataUsingEncoding:4];if(!data){[self studioNote:@"没有可导出的预览。"];return;}
  NSSavePanel*p=NSSavePanel.savePanel;p.nameFieldStringValue=pdf?F(@"%@.pdf",m[@"name"]):@"确认栏模板.json";
  [p beginSheetModalForWindow:panel completionHandler:^(NSModalResponse r){if(r==NSModalResponseOK)[self studioNote:[data writeToURL:p.URL atomically:YES]?@"已保存":@"保存失败"];}];
 }
}


// Observe release only. Never post mouse events or move the pointer.
-(void)observeLeaderMoves{
 __weak Controller*owner=self;
 leaderMonitor=[NSEvent addGlobalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDragged|NSEventMaskLeftMouseUp handler:^(NSEvent*e){
  Controller*c=owner;if(!c)return;
  if(e.type==NSEventTypeLeftMouseDragged){c->sawLeaderDrag=YES;return;}
  if(!c->sawLeaderDrag)return;
  c->sawLeaderDrag=NO;
  NSRunningApplication*front=NSWorkspace.sharedWorkspace.frontmostApplication;
  NSInteger kind=designHost(front);if(kind<1||![PREF boolForKey:F(@"leader461.%ld",(long)kind)])return;
  NSUInteger ticket=++c->leaderTicket;
  after(.18,^{
   if(ticket!=c->leaderTicket||c->busy||NSEvent.pressedMouseButtons||front.terminated||!front.active)return;
   [c route:nil];
   if(c->hostApp.processIdentifier!=front.processIdentifier)return;
   if(kind==1){
    if(!c->fetchingArt&&c->mode==16&&c->readyKey&&CGPreflightPostEventAccess()&&![choice() isEqual:@"手动"]&&!(NSEvent.modifierFlags&(NSEventModifierFlagCommand|NSEventModifierFlagControl|NSEventModifierFlagOption|NSEventModifierFlagShift)))
     [c pressHost:@{@"action":@"relink",@"auto":@YES,@"color":@"#000000"}];
    return;
   }
   c->busy=YES;
   [c runPress:@{@"action":@"relink",@"ps":@(kind==3),@"auto":@YES}];
   c->busy=NO;
  });
 }];
}
