-(void)buildLines{
 Surface*v=linePanel=[[Surface alloc]initWithFrame:RECT(0,H+40,W,400)];[rootView addSubview:v];v.hidden=YES;
 Surface*card=[[Surface alloc]initWithFrame:RECT(16,12,320,115)];tone(card,@"EAF5EF",9);[v addSubview:card];
 label(card,@"线段实测  ·  mm",RECT(11,9,163,22),13,white,.4);
 key(card,RECT(219,6,92,27),@"读取线段",nil,self,@selector(lineAction:),cell,white).tag=0;
 for(int i=0;i<4;i++){
  CGFloat x=10+155*(i%2),y=44+34*(i/2);
  label(card,(@[@"长度",@"角度",@"水平 ΔX",@"垂直 ΔY"])[i],RECT(x,y,52,21),11,soft,.1);
  lineStats[i]=label(card,@"—",RECT(x+51,y-1,97,22),13,white,.4);lineStats[i].font=[NSFont monospacedDigitSystemFontOfSize:13 weight:.4];
 }
 key(v,RECT(16,136,320,34),@"一键拉直",nil,self,@selector(lineAction:),mint,@"FFFFFF").tag=1;
 label(v,@"旋转与改长 · 固定点",RECT(17,184,167,24),12,soft,.2);
 lineAnchor=popup(v,182,178,157,@[@"起点",@"中点",@"终点"],1,self);lineAnchor.action=NULL;
 lineDegrees=entry(v,RECT(16,216,94,31),@"30",self,@selector(lineAction:));lineDegrees.tag=2;
 lineDegrees.toolTip=@"单位为度，正数逆时针，负数顺时针。水平为 0°，垂直为 90°。";
 key(v,RECT(117,216,106,31),@"再转角度 °",nil,self,@selector(lineAction:),cell,white).tag=2;
 key(v,RECT(230,216,106,31),@"设为角度 °",nil,self,@selector(lineAction:),cell,white).tag=3;
 lineLength=entry(v,RECT(16,255,94,31),@"300",self,@selector(lineAction:));lineLength.tag=4;
 lineUnit=popup(v,114,256,77,@[@"mm",@"cm"],0,self);lineUnit.action=NULL;
 key(v,RECT(196,255,140,31),@"指定实际长度",nil,self,@selector(lineAction:),cell,white).tag=4;
 lineCount=entry(v,RECT(16,294,94,31),@"2",self,@selector(lineAction:));lineCount.tag=5;
 label(v,@"份",RECT(136,300,33,21),12,soft,.1);
 key(v,RECT(196,294,140,31),@"线段等分",nil,self,@selector(lineAction:),cell,white).tag=5;
 key(v,RECT(16,339,156,36),@"垂直平分线",nil,self,@selector(lineAction:),cell,white).tag=6;
 key(v,RECT(180,339,156,36),@"延伸至相交",nil,self,@selector(lineAction:),cell,white).tag=7;
}
-(void)clearLineStats{for(int i=0;i<4;i++)lineStats[i].stringValue=@"—";}
-(void)lineAction:(NSControl*)sender{
 if(busy)return;
 NSInteger i=sender.tag;
 NSArray*ops=@[@"read",@"snap",@"rotate",@"absolute",@"length",@"divide",@"normal",@"extend"];
 double value=0;
 if(i>=2&&i<=5){
  NSTextField*field=i==4?lineLength:i==5?lineCount:lineDegrees;
  NSString*s=[[field.stringValue stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet] stringByReplacingOccurrencesOfString:@"," withString:@"."];
  char*end=NULL;value=strtod(s.UTF8String,&end);
  if(!s.length||!end||*end||!isfinite(value)||fabs(value)>1000000){[self message:@"请输入有效数值。"];return;}
  if(i==4){if(lineUnit.indexOfSelectedItem)value*=10;if(value<.001){[self message:@"长度至少 0.001 mm。"];return;}}
  if(i==5&&(value<2||value>500||floor(value)!=value)){[self message:@"等分请输入 2 至 500 的整数。"];return;}
 }
 NSString*num=[F(@"%.6f",value) stringByReplacingOccurrencesOfString:@"-" withString:@"N"];
 [self clearLineStats];[self execute:F(@"CDRBOX1:trace:line:%@:%@:%ld",ops[i],num,(long)lineAnchor.indexOfSelectedItem)];
}
-(void)waitLine:(NSInteger)change ticket:(NSInteger)t tries:(int)n{
 if(t!=pickTicket||mode!=14)return;
 NSPasteboard*p=NSPasteboard.generalPasteboard;
 if(p.changeCount!=change){
  NSString*s=[p stringForType:NSPasteboardTypeString];NSArray*a=[s componentsSeparatedByString:@":"];
  if([s hasPrefix:@"DBLINE:"]&&a.count==5){
   for(int i=0;i<4;i++)lineStats[i].stringValue=F(@"%.3f%@",[a[i+1]doubleValue],i==1?@"°":@"");
   [self message:@"按端点实测 · 水平 0°，垂直 90°，正数逆时针。"];return;
  }
 }
 if(n<=0){[self message:@"未收到读数，请在 CDR 单选一条直线后读取。"];return;}
 after(.12,^{[self waitLine:change ticket:t tries:n-1];});
}
-(void)linePage:(id)sender{[self display:14];}
