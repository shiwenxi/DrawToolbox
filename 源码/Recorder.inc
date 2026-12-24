- (void)refreshRecorder{
 NSString*shown=keyName(candidateKey?:savedKey());
 NSString*text=recording&&!candidateKey?@"请按下快捷键…":shown;
 paint(recordButton,text,recording?@"CDE7DB":@"F0F6F2",recording?mint:white,15);
 recordButton.layer.borderWidth=recording?1.5:1;
 recordButton.layer.borderColor=uiColor(recording?mint:@"ABCABA").CGColor;
 paint(confirmButton,queuedKey?@"取消":@"确定",queuedKey?cell:mint,queuedKey?white:@"FFFFFF",13);
 paint(modeButton,F(@"切换模式（%@ / 手动）",keyName(savedKey())),cell,white,13);
 if(queuedKey)recordHint.stringValue=@"等待 CDR 退出后应用，请保持工具箱打开。";
 else if(recording)recordHint.stringValue=candidateKey?@"可重新按键，点「确定」保存，Esc 取消。":@"请按组合键或 F 键，按 Esc 取消。";
 else recordHint.stringValue=@"点击下框录入。CDR 运行时，退出后自动应用。";
}
- (void)cancelRecording{
 if(monitor){[NSEvent removeMonitor:monitor];monitor=nil;}
 recording=NO;panel.becomesKeyOnlyIfNeeded=YES;
 if(!queuedKey)candidateKey=nil;
 [self refreshRecorder];
}
- (void)recordCode:(unsigned)code flags:(NSUInteger)flags{
 if(!recording)return;
 if(code==53){[self cancelRecording];return;}
 candidateKey=fromKey(code,flags);
 [self refreshRecorder];
 if(!candidateKey)recordHint.stringValue=@"请用 ⌘、⌥ 或 ⌃ 加字母或数字，或按 F 键。";
}
- (void)beginRecording:(id)sender{
 if(queuedKey||busy||setupTask){[self message:@"请先完成或取消当前操作。"];return;}
 [self cancelRecording];
 recording=YES;panel.becomesKeyOnlyIfNeeded=NO;
 [APP activateIgnoringOtherApps:YES];[panel makeKeyAndOrderFront:nil];
 [self refreshRecorder];
 monitor=[NSEvent addLocalMonitorForEventsMatchingMask:(1UL<<10) handler:^NSEvent*(NSEvent*e){
   if(!self->recording||![self->panel isKeyWindow]||self->mode!=3)return e;
   if(![e isARepeat])[self recordCode:e.keyCode flags:e.modifierFlags];
   return nil;
 }];
}
- (void)confirmRecording:(id)sender{
 if(queuedKey){
   queuedKey=nil;[self cancelRecording];[self message:@"已取消，原快捷键保持不变。"];return;
 }
 if(busy||setupTask)return;
 if(!candidateKey){[self beginRecording:nil];return;}
 NSString*next=candidateKey;
 [self cancelRecording];
 if([NSRunningApplication runningApplicationsWithBundleIdentifier:cdrID].count){
   queuedKey=next;candidateKey=next;
   [self refreshRecorder];[self message:@"保存文档并退出 CDR，当前绑定暂时不变。"];return;
 }
 [self applyKey:next];
}
- (void)applyKey:(NSString*)spec{
 queuedKey=nil;candidateKey=nil;applyingKey=spec;
 [self refreshRecorder];[self startSetup:@"bind"];
}
- (void)checkQueue{
 if(recording&&![panel isKeyWindow])[self cancelRecording];
 if(!queuedKey||busy||setupTask)return;
 if(![NSRunningApplication runningApplicationsWithBundleIdentifier:cdrID].count)
   [self applyKey:queuedKey];
}
