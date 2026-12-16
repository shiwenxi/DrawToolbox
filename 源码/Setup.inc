- (void)setupFinished:(NSString*)action code:(int)code{
 setupTask=nil;
 BOOL probe=same(action,@"probe"),binding=same(action,@"bind");
 if(binding){
   NSString*spec=applyingKey;applyingKey=nil;
   if(code!=0&&code!=31){
     [self refreshRecorder];
     NSString*problem=code==20?F(@"%@ 已被占用，原快捷键未改。",keyName(spec)):
       code==10?@"CDR 尚未完全退出，请退出后重新确认。":
       code==11?@"请先启动一次 CDR 2025 并完全退出。":
       code==13?@"同名脚本已被修改，未更改快捷键。":
       code==16?@"旧快捷键已被改用，请先核对 CDR 设置。":
       @"未能安全写入，请检查默认工作区和脚本。";
     setupInfo.stringValue=problem;setupInfo.toolTip=problem;
     if(mode==3)[self message:problem];return;
   }
   [PREF setObject:spec forKey:@"shortcutSpec"];
   [PREF setObject:keyName(spec) forKey:@"trigger"];
   [self refreshRecorder];
 }
 NSString*name=keyName(savedKey());
 readyKey=code==0||code==31;
 if(readyKey)verifiedWorkspace=workspaceData();
 if(probe && code==0 && [[NSFileManager defaultManager]fileExistsAtPath:pathJS()]){
   setupInfo.stringValue=F(@"%@ 已绑定到脚本检查器的「运行」",name);
   [self refreshKey];return;
 }
 if(probe && code==0){readyKey=NO;code=21;}
 if(!probe && readyKey && ![PREF objectForKey:@"trigger"])[PREF setObject:name forKey:@"trigger"];
 if(mode!=3 && !probe)[self display:3];
 NSString*result=nil;
 switch(code){
   case 0:result=F(@"已绑定 %@，请启动 CDR 并选中脚本。",name);break;
   case 31:result=F(@"已确认 %@ 绑定，请选中工具箱脚本。",name);break;
   case 32:result=@"已恢复工具箱安装前的脚本和快捷键。";break;
   case 10:result=@"请保存文件并按 ⌘Q 退出 CDR，再点安装或修复。";break;
   case 11:result=probe?@"启动过 CDR 2025 后，请退出 CDR 并点安装。":@"找不到默认工作区，请先启动并退出 CDR 2025。";break;
   case 12:result=@"多工作区或路径异常，未改动。请使用手动模式。";break;
   case 13:result=@"同名脚本已自定义，未覆盖。请先核对文件。";break;
   case 14:result=@"没有本安装器可恢复的更改。";break;
   case 15:result=@"配置正在使用或已变化，请稍后重试。";break;
   case 16:result=@"绑定后来已被修改，为保护现有配置已暂停恢复。";break;
   case 20:result=F(probe?@"%@ 已占用。安装可启用手动模式。":@"%@ 已占用，保留原绑定，脚本可手动运行。",name);break;
   case 21:result=@"已检测到快捷键，请退出 CDR 后安装脚本。";break;
   default:result=@"无法验证工作区或系统组件，请查看安装说明。";break;
 }
 setupInfo.stringValue=result;setupInfo.toolTip=result;
 [self refreshKey];
 if(mode==3)[self message:readyKey?@"脚本检查器 → 选中「绘图工具箱」。":@"仅操作 CDR 2025 的默认工作区。"];
}
- (void)pollSetup:(NSString*)action{
 if(setupTask.running){after(.1,^{[self pollSetup:action];});return;}
 [self setupFinished:action code:setupTask.terminationStatus];
}
- (void)startSetup:(NSString*)action{
 if(queuedKey){[self message:@"请先取消等待中的快捷键修改。"];return;}
 if(recording){[self message:@"请先点确定保存快捷键，或按 Esc 取消。"];return;}
 if(busy||setupTask){[self message:@"正在处理，请稍候。"];return;}
 if(!same(action,@"probe")&&[NSRunningApplication runningApplicationsWithBundleIdentifier:cdrID].count){
   if(same(action,@"bind"))[self setupFinished:action code:10];
   else [self message:@"请先保存文档，按 ⌘Q 完全退出 CorelDRAW 2025。"];return;
 }
 NSString*path=[[NSBundle mainBundle]pathForResource:@"Setup" ofType:@"pl"];
 setupInfo.stringValue=@"正在核对工作区与快捷键…";
 setupTask=[NSTask new];setupTask.executableURL=[NSURL fileURLWithPath:@"/usr/bin/perl"];
 if(path)setupTask.arguments=@[path,action,applyingKey?:savedKey()];
 if(!path||![setupTask launchAndReturnError:NULL]){[self setupFinished:action code:19];return;}
 [self pollSetup:action];
}
- (void)installTools:(id)sender{[self startSetup:@"install"];}
- (void)repairTools:(id)sender{[self startSetup:@"repair"];}
- (void)restoreTools:(id)sender{
 NSAlert*a=[NSAlert new];a.messageText=@"恢复安装前的配置？";
 a.informativeText=@"只撤销安装器新增的绑定并还原原脚本。首次安装前没有脚本时会移除该脚本。保留其他快捷键和面板布局。";
 [a addButtonWithTitle:@"取消"];[a addButtonWithTitle:@"恢复"];
 NSInteger level=panel.level;panel.level=0;NSInteger answer=[a runModal];panel.level=level;
 if(answer==1001)[self startSetup:@"restore"];
}
