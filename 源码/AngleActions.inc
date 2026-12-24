-(void)angleModeChanged:(id)sender{
 NSInteger m=angleType.indexOfSelectedItem;
 if(angleView.sectors.count&&m<2)angleView.selected=m?angleView.high:angleView.low;
 if(m==2&&sender)angleView.selected=-1;
 angleView.needsDisplay=YES;
 if(mode==12)status.stringValue=m==2?@"读取后点击预览中的夹角，再点标注。":@"可直接标注，也可读取线段后点选夹角。";
}
-(void)loadAngle:(id)sender{
 if(busy)return;
 [angleView reset];[self execute:@"CDRBOX1:trace:angle:5:0:5:3:12:C0M0Y0K100"];
}
-(void)showAngle:(NSString*)raw{
 if(mode!=12)return;
 NSArray*a=[raw componentsSeparatedByString:@":"];
 if(a.count!=6&&a.count!=8){[self message:@"线段读取不完整，请重新读取。"];return;}
 NSMutableArray*list=[NSMutableArray array];
 for(int i=4;i<a.count;i++){
  NSArray*v=[a[i] componentsSeparatedByString:@","];
  if(v.count!=2||!([v[1]doubleValue]>0&&[v[1]doubleValue]<360))return;
  [list addObject:v];
 }
 if([a[2]integerValue]<0||[a[3]integerValue]<0||[a[2]integerValue]>=list.count||[a[3]integerValue]>=list.count)return;
 angleView.sectors=list;angleView.token=a[1];angleView.low=[a[2]integerValue];angleView.high=[a[3]integerValue];
 [self angleModeChanged:nil];
}
-(void)waitAngle:(NSInteger)change ticket:(NSInteger)t tries:(int)n{
 if(t!=pickTicket||mode!=12)return;
 NSPasteboard*p=NSPasteboard.generalPasteboard;
 if(p.changeCount!=change){
  NSString*s=[p stringForType:NSPasteboardTypeString];
  if([s hasPrefix:@"DBANG:"]){[self showAngle:s];return;}
 }
 if(!n){[self message:@"未收到角度，请确认 CDR 已运行工具箱脚本。"];return;}
 after(.12,^{[self waitAngle:change ticket:t tries:n-1];});
}
