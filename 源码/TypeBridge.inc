- (void)openType:(id)sender{
 [self display:mode==10?0:10];
}
- (void)waitTypeCopy:(NSInteger)old pid:(int)pid retries:(int)n{
 NSPasteboard*pb=NSPasteboard.generalPasteboard;
 if(hostApp.processIdentifier!=pid||NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier!=pid){[finder note:@"目标已切换，已停止读取。"];return;}
 if(pb.changeCount!=old){
   NSImage*im=[[NSImage alloc]initWithPasteboard:pb];if(im){[finder receive:im face:nil];return;}
 }
 if(n>0)after(.12,^{[self waitTypeCopy:old pid:pid retries:n-1];});else [finder note:@"CDR 未返回图像。请组合选中的转曲字，或粘贴截图。"];
}
- (void)readType{
 [self route:nil];if(busy||!hostApp){[finder note:@"请打开目标软件并选中需要识别的文字。"];return;}
 [finder note:F(finder->autoOnline?@"正在读取 %@，样图将发送到 YuzuMarker。":@"正在读取 %@，不会自动上传。",hostLabel.stringValue)];
 if(hostKind==1){
  if(!CGPreflightPostEventAccess()){[finder note:@"请授权辅助功能，或在 CDR 复制对象后回到这里粘贴。"];return;}
  int pid=hostApp.processIdentifier;[hostApp activateWithOptions:2];
  after(.38,^{
   NSInteger old=NSPasteboard.generalPasteboard.changeCount;
   if(self->hostApp.processIdentifier!=pid||!sendShortcut(pid,@"1:c")){[self->finder note:@"CDR 尚未回到前台，请重试。"];return;}
   [self waitTypeCopy:old pid:pid retries:24];
  });return;
 }
 NSString*file=[NSTemporaryDirectory() stringByAppendingPathComponent:F(@"DrawType-%@.png",NSProcessInfo.processInfo.globallyUniqueString)];
 NSString*src=readJS([[NSBundle mainBundle]pathForResource:@"FontRead" ofType:@"jsx"]);
 if(!src){[finder note:@"缺少选区读取脚本。"];return;}
 src=[[src stringByReplacingOccurrencesOfString:@"__PS__" withString:hostKind==3?@"true":@"false"]stringByReplacingOccurrencesOfString:@"__FILE__" withString:[file stringByReplacingOccurrencesOfString:@"'" withString:@"\\'"]];
 NSDictionary*err=nil;NSString*program=F(@"tell application \"%@\" to do javascript \"%@\"",escaped(hostApp.bundleURL.path),escaped(src));
 busy=YES;NSString*s=[[[NSAppleScript alloc]initWithSource:program]executeAndReturnError:&err].stringValue;busy=NO;
 NSImage*im=[[NSImage alloc]initWithData:[NSData dataWithContentsOfFile:file]];[NSFileManager.defaultManager removeItemAtPath:file error:nil];
 if([s hasPrefix:@"OK:"]&&im)[finder receive:im face:[s substringFromIndex:3]];
 else [finder note:s?:err[@"NSAppleScriptErrorMessage"]?:@"未读取到选区，试试粘贴截图。"];
}
- (void)applyType:(NSString*)ps{
 [self route:nil];
 if(busy||!hostApp){[finder note:@"请先在目标软件选中可编辑文字。"];return;}
 NSFont*face=[NSFont fontWithName:ps size:20];
 if(!face||!same(face.fontName,ps)){[finder note:@"未找到这款字体，请确认已安装。"];return;}
 if(hostKind==1){
   NSFontTraitMask traits=[NSFontManager.sharedFontManager traitsOfFont:face];
   int style=((traits&NSBoldFontMask)?1:0)|((traits&NSItalicFontMask)?2:0);
   BOOL linkedRegular=NO;NSArray*linked=corelFamilies(face,&linkedRegular);
   if(linkedRegular&&[linked containsObject:corelNames(face).firstObject])style=0;
   NSMutableString*command=[F(@"CDRBOX1:typeface:%d",style) mutableCopy];int count=0;
   for(NSString*n in corelNames(face)){
    NSString*hex=fontHex(n);if(!hex||command.length+1+hex.length>700)continue;
    [command appendFormat:@":%@",hex];count++;
   }
   if(!count){[finder note:@"字体名称过长。"];return;}
   [self execute:command];
 }else{
   NSString*hex=fontHex(ps);if(!hex){[finder note:@"字体名称过长。"];return;}
   busy=YES;NSString*r=adobeRun(hostApp,F(@"CDRBOX1:typeface:%@",hex),@"");busy=NO;
   [finder note:[r hasPrefix:@"ERR:"]?[r substringFromIndex:4]:F(@"%@ · %@",r,face.displayName)];
 }
}
