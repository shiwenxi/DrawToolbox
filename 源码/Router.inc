- (void)route:(id)sender{
 if(busy)return;
 NSWorkspace*w=[NSWorkspace sharedWorkspace];NSRunningApplication*f=w.frontmostApplication;
 int fixed=(int)hostPicker.indexOfSelectedItem,kind=fixed?:designHost(f);
 if(!kind)kind=hostKind;
 NSArray*all=w.runningApplications;
 NSRunningApplication*chosen=nil;
 if(designHost(f)&&designHost(f)==kind)chosen=f;
 for(int pass=0;pass<2&&!chosen;pass++)for(int i=0;i<all.count;i++){
   NSRunningApplication*t=all[i];int k=designHost(t);
   if(!k||(kind&&kind!=k)||(!pass&&t.processIdentifier!=hostApp.processIdentifier))continue;
   chosen=t;kind=k;break;
 }
 if(!chosen&&!fixed&&kind){for(int i=0;i<all.count;i++)if(designHost(all[i])){chosen=all[i];kind=designHost(chosen);break;}}
 if((queuedKey||setupTask)&&kind==1&&chosen&&!same(cdrID,chosen.bundleIdentifier)){hostApp=nil;return;}
 if(kind==1&&chosen&&!same(cdrID,chosen.bundleIdentifier)){
   changeCDR(yearOf(chosen.bundleIdentifier));[PREF setObject:cdrYear forKey:@"lastCDR"];
   readyKey=NO;verifiedWorkspace=nil;[self startSetup:@"probe"];
 }
 if(hostApp.processIdentifier!=chosen.processIdentifier||kind!=hostKind){
   if(hostKind==3&&kind!=3)[partMenu selectItemAtIndex:0];
   [angleView reset];[self clearLineStats];pickTicket++;picking=readingEAN=scanningEAN=mixPicking=NO;
   if(auditHash)[self clearAudit:nil];if(mode==8)[self display:7];
 }
 BOOL boardChanged=hostApp.processIdentifier!=chosen.processIdentifier;hostKind=kind;hostApp=chosen;if(studio&&mode>=16&&studioKind!=kind)[self syncStudio];if(boardChanged&&board)[self boardSetup];
 NSString*labelName=kind==1?F(@"CDR %@",cdrYear):kind==2?@"Illustrator":kind==3?@"Photoshop":@"设计软件";
 hostLabel.stringValue=chosen?F(@"%@  ·  %@",labelName,versionOf(chosen)):F(@"%@  ·  未启动",labelName);
 hostLabel.toolTip=chosen.bundleURL.path;
 measureType.stringValue=kind==3?@"图层标注  ·  mm":@"静态矢量  ·  mm";
 selectBtn.enabled=kind!=3&&auditChoice&&auditHash;
 areaMenu.autoenablesItems=NO;
 if(kind==3){
   if(partMenu.indexOfSelectedItem!=1)[partMenu selectItemAtIndex:1];
   if(areaMenu.indexOfSelectedItem==2)[areaMenu selectItemAtIndex:1];
 }
 partMenu.enabled=kind!=3;
 [areaMenu itemAtIndex:2].enabled=kind!=3;
 [areaMenu itemAtIndex:1].title=kind==3?@"当前画布":kind==2?@"当前画板":@"当前页面";
 [areaMenu itemAtIndex:2].title=kind==2?@"整份文档":@"全部页面";
 areaMenu.toolTip=kind==3?@"PS 选中对象为当前活动图层，页面为当前画布":@"选区、当前画板或全部画板";
 if(kind==3){hint.stringValue=@"PS 请选择矢量形状层";partMenu.toolTip=@"PS 统计文字和纯色填充层，不统计像素和描边";}
 else if(mode==4||mode==5)hint.stringValue=mode==4?@"支持转曲圆角和正圆":@"选择正圆或转曲正圆，逐个标注直径";
 if(kind!=3)partMenu.toolTip=@"选择填充和轮廓的匹配范围";
 cdrLabel.stringValue=F(@"CDR %@ 安装与维护 · AI / PS 无需安装",cdrYear);
}
- (void)adobeCommand:(NSString*)cmd{
 busy=YES;
 NSString*file=[NSTemporaryDirectory() stringByAppendingPathComponent:F(@"DrawBar-%@.png",[NSProcessInfo processInfo].globallyUniqueString)];
 if(hostKind==2&&[cmd hasPrefix:@"CDRBOX1:audit:"]&&[cmd containsString:@":scan:"]){
  NSRunningApplication*target=hostApp;NSString*token=auditToken;NSInteger scanScope=areaMenu.indexOfSelectedItem;
  overview.stringValue=@"正在统计 Illustrator 颜色…";
  [self message:@"正在统计 Illustrator 颜色…"];
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
   NSString*reply=adobeRun(target,cmd,file);
   dispatch_async(dispatch_get_main_queue(),^{
    self->busy=NO;
    if(target.terminated||target.processIdentifier!=self->hostApp.processIdentifier||![token isEqual:self->auditToken]||scanScope!=self->areaMenu.indexOfSelectedItem){
     [self renderAudit];[self message:@"统计范围已改变，请重新统计"];return;
    }
    if(![self receiveAudit:reply]){
     [self renderAudit];[self message:[reply hasPrefix:@"ERR:"]?[reply substringFromIndex:4]:@"未读到有效统计结果"];
    }
   });
  });
  return;
 }
 NSString*result=adobeRun(hostApp,cmd,file);
 busy=NO;
 BOOL scan=scanningEAN;
 scanningEAN=readingEAN=mixPicking=picking=NO;
 pickTicket++;
 if([result hasPrefix:@"PHOTO:"]){
  NSData*data=[NSData dataWithContentsOfFile:file];
  [[NSFileManager defaultManager]removeItemAtPath:file error:NULL];
  NSArray*dim=[result componentsSeparatedByString:@":"];
  if(mode==20&&scan){[self studioImage:[[NSImage alloc]initWithData:data] key:@"qr" name:@"选中对象"];return;}
  NSData*flat=flattenEAN(data);
  if(!flat||dim.count!=3){[self message:@"请选中完整的条码图片。"];return;}
  [self message:@"正在本机识别条码…"];NSInteger ticket=pickTicket;
  if(!visionQueue)visionQueue=[NSOperationQueue new];
  [visionQueue addOperationWithBlock:^{@autoreleasepool{
    NSString*s=photoSettings(flat,[dim[1] doubleValue],[dim[2] doubleValue]);
    [[NSOperationQueue mainQueue]addOperationWithBlock:^{
      if(self->mode!=6||ticket!=self->pickTicket)return;
      if(scan&&([s hasPrefix:@"DBEXT:"]||[s hasPrefix:@"DBONLY:"]))[self showScan:[s componentsSeparatedByString:@":"][1]];
      else [self applyEAN:s];
    }];
  }}];return;
 }
 [[NSFileManager defaultManager]removeItemAtPath:file error:NULL];
 if([result hasPrefix:@"ERR:"]){[self message:[result substringFromIndex:4]];return;}
 if([result hasPrefix:@"DBBOARD:"]){[self boardReply:result];return;}
 if([result hasPrefix:@"DBANG:"]){[self showAngle:result];return;}
 if([result hasPrefix:@"INK:"]){
   Ink4 v;if(readInk([result substringFromIndex:4],&v)){if(mode>=8)[self showMix:v];else [self setMainInk:v];[self message:F(@"%@ %@",mode==2?@"已按对象颜色更新配色":@"已取色",bookCode(v,1))];}return;
 }
 if([result hasPrefix:@"DBS"]&&![result hasPrefix:@"DBSCAN:"]){if(![self receiveAudit:result])[self message:@"未读到有效统计结果"];return;}
 if([result hasPrefix:@"EAN13:"]||[result hasPrefix:@"DBSCAN:"]){[self applyEAN:result];return;}
 [self message:result];
}
