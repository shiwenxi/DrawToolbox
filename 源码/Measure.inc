#import "AngleActions.inc"
- (void)buildMeasure{
 Surface*v=measureView; kindTitle=label(v,@"标尺设置",RECT(16,13,134,23),16,white,.38);
 measureType=label(v,@"静态矢量  ·  mm",RECT(222,17,122,18),12,soft,.1);
 diagram=[[Diagram alloc]initWithFrame:RECT(16,45,320,110)];tone(diagram,@"EAF5EF",9);[v addSubview:diagram];
 angleView=[[AnglePreview alloc]initWithFrame:RECT(16,45,320,110)];tone(angleView,@"EAF5EF",9);[v addSubview:angleView];[angleView reset];
 key(angleView,RECT(193,68,111,31),@"读取线段",nil,self,@selector(loadAngle:),cell,white);
 __weak Controller*weak=self;
 angleView.choose=^{Controller*c=weak;if(c){[c->angleType selectItemAtIndex:2];[c message:F(@"已选 %.3f° · 点击标注两线夹角", [c->angleView.sectors[c->angleView.selected][1]doubleValue])];}};
 scopeTitle=label(v,@"范围",RECT(17,170,70,19),12,soft,0);
 axisTitle=label(v,@"方向",RECT(181,170,70,19),12,soft,0);
 scope=popup(v,13,189,159,@[@"整体外框",@"逐个标注"],[PREF doubleForKey:@"scope"],self);
 axis=popup(v,177,189,162,@[@"宽和高",@"仅宽度",@"仅高度"],[PREF doubleForKey:@"axes"],self);
 corner=popup(v,13,189,159,@[@"右上角",@"左上角",@"右下角",@"左下角",@"全部圆角"],[PREF doubleForKey:@"corner"],self);
 pathMode=[NSSegmentedControl segmentedControlWithLabels:@[@"分段展开",@"圆角段长",@"仅总长度"] trackingMode:NSSegmentSwitchTrackingSelectOne target:self action:@selector(setPathMode:)];
 pathMode.frame=RECT(13,47,326,31);pathMode.selectedSegment=0;[v addSubview:pathMode];
 pathInfo=label(v,@"",RECT(20,87,311,63),13,soft,.1);pathInfo.maximumNumberOfLines=3;pathInfo.lineBreakMode=NSLineBreakByWordWrapping;
 pathStart=popup(v,13,189,159,@[@"左下角附近",@"左上角附近",@"右上角附近",@"右下角附近",@"路径首节点"],0,self);
 pathDir=popup(v,177,189,162,@[@"顺时针",@"逆时针",@"沿原路径",@"反向"],0,self);
 angleType=popup(v,13,189,326,@[@"自动小角",@"自动大角",@"自由选角"],0,self);angleType.action=@selector(angleModeChanged:);
 hint=label(v,@"",RECT(181,191,160,23),12,soft,0);
 runBtn=key(v,RECT(16,361,320,35),@"标注宽高",nil,self,@selector(measure:),mint,@"FFFFFF");
 label(v,@"间距 (mm)",RECT(17,226,100,20),12,soft,0);
 label(v,@"小数位",RECT(118,226,75,20),12,soft,0);label(v,@"文字大小",RECT(221,226,108,20),12,soft,0);
 gap=entry(v,RECT(16,249,88,27),[PREF stringForKey:@"gap"]?:@"8",self,@selector(settings:));
 precision=popup(v,113,248,94,@[@"0 位",@"1 位",@"2 位",@"3 位"],[PREF objectForKey:@"dp"]?[PREF doubleForKey:@"dp"]:1,self);
 font=popup(v,215,248,123,@[@"自适应",@"8 pt",@"12 pt",@"18 pt",@"24 pt",@"36 pt",@"48 pt",@"72 pt",@"120 pt",@"240 pt"],[PREF doubleForKey:@"font"],self);
 label(v,@"CMYK",RECT(17,295,58,20),12,soft,0);
 inkKey=proofButton(v,RECT(69,289,53,29),self,@selector(well:));
 inkEntry=entry(v,RECT(128,289,118,29),bookCode(measurePlate,1),self,@selector(settings:));
 inkEntry.font=[NSFont monospacedSystemFontOfSize:11 weight:.2];inkEntry.toolTip=@"C/M/Y/K 百分比";
 key(v,RECT(252,289,84,29),@"恢复默认",nil,self,@selector(defaults:),cell,white);
 for(int i=0;i<10;i++)inkSwatch[i]=proofButton(v,RECT(16+i*32.3,326,28,24),self,@selector(presetInk:));
 [self settings:nil];
}
- (void)refreshMeasureProof{
 diagram.ink=proofColor(pressSpace,measurePlate);diagram.needsDisplay=YES;
 paintProof(inkKey,diagram.ink,@"选色",12);
 NSArray*inks=@[@"000000",@"FFFFFF",@"FF0000",@"FF8A00",@"FFD600",@"00AC67",@"18B9C6",@"0066FF",@"9646FF",@"FF0080"];
 for(int i=0;i<10;i++){
   Ink4 v=localInk(inks[i]);NSButton*k=inkSwatch[i];
   paintProof(k,proofColor(pressSpace,v),@"",10);
   k.toolTip=bookCode(v,1);[k setAccessibilityLabel:F(@"标注颜色 %@",bookCode(v,2))];
 }
}
- (void)presetInk:(NSButton*)sender{
 [panel makeFirstResponder:nil];
 inkEntry.stringValue=sender.toolTip;[self settings:sender];
}
- (void)defaults:(id)s{
 [corner selectItemAtIndex:0];[scope selectItemAtIndex:0];[axis selectItemAtIndex:0];[precision selectItemAtIndex:1];[font selectItemAtIndex:0];
 gap.stringValue=@"8";inkEntry.stringValue=cmykCode(@"18B9C6",1);[self settings:nil];
}
- (void)settings:(id)sender{
 Ink4 value;
 if(!readInk(inkEntry.stringValue,&value)){if(sender)[self message:@"请输入 C/M/Y/K，例如 0/51/29/25。"];return;}
 measurePlate=value;ink=bookCode(value,0);inkEntry.stringValue=bookCode(value,1);
 if(sender&&status)[self message:F(@"标注颜色 %@ · 文字与线条同步",bookCode(value,2))];
 diagram.axes=axis.indexOfSelectedItem;diagram.decimal=precision.indexOfSelectedItem;
 [self refreshMeasureProof];
 [PREF setDouble:diagram.axes forKey:@"axes"];[PREF setDouble:diagram.decimal forKey:@"dp"];
 [PREF setDouble:scope.indexOfSelectedItem forKey:@"scope"];[PREF setDouble:font.indexOfSelectedItem forKey:@"font"];
 [PREF setDouble:corner.indexOfSelectedItem forKey:@"corner"];[PREF setObject:ink forKey:@"measureCMYK"];
 NSString*v=[gap.stringValue stringByReplacingOccurrencesOfString:@"," withString:@"."];
 char*tail=NULL;double g=strtod(v.UTF8String,&tail);
 if(!isfinite(g)||g<1||g>500||!tail||*tail){if(sender)[self message:@"间距应为 1 至 500 毫米。"];return;}
 gap.stringValue=F(@"%.3f",g);gap.stringValue=F(@"%g",gap.stringValue.doubleValue);
 [PREF setObject:gap.stringValue forKey:@"gap"];
}
- (void)setPathMode:(id)sender{
 NSInteger i=pathMode.selectedSegment;
 diagram.demo=i;diagram.needsDisplay=YES;
 pathStart.hidden=pathDir.hidden=scopeTitle.hidden=axisTitle.hidden=i!=0;
 pathInfo.stringValue=@[@"按节点展开成一条水平尺寸线，逐段标注长度，最后汇总全长。",@"在原图旁标注弧长 S 和两侧直线。共用直线只标一次。例：R10 的 90° 弧长为 15.708 mm。",@"只在图形下方标注一个数值。闭合路径显示周长，开放路径显示全长。"][i];
 paint(runBtn,@[@"展开路径并标注总长",@"标注圆角与相邻段长",@"标注路径总长"][i],mint,@"FFFFFF",14);
 diagram.toolTip=pathInfo.stringValue;status.stringValue=i==0?@"选一条路径 · 开放路径从端点展开。":i==1?@"弧长单位为 mm，半径请使用 R角。":@"选一条闭合轮廓或开放路径。";
}
- (void)measure:(id)sender{
 [panel makeFirstResponder:nil];Ink4 v;if(!readInk(inkEntry.stringValue,&v)){[self message:@"请输入 C/M/Y/K，例如 0/51/29/25。"];return;}[self settings:nil];
 if(!same(gap.stringValue,[PREF stringForKey:@"gap"])){[self message:@"请将间距改为 1 至 500 毫米。"];return;}
 NSArray*directions=@[@"wh",@"w",@"h"];const int fonts[]={0,8,12,18,24,36,48,72,120,240};
 if(mode==12||mode==13){
  NSInteger opt=pathStart.indexOfSelectedItem;NSString*extra=@"";
  if(mode==12){
   NSInteger type=angleType.indexOfSelectedItem;
   if(type==2){
    if(!angleView.sectors.count||angleView.selected<0){[self message:@"请先读取线段并点击要标注的角。"];return;}
    opt=10+angleView.selected;extra=F(@":%@",angleView.token);
   }else opt=type?7:6;
  }
  [self execute:F(@"CDRBOX1:trace:%@:%ld:%ld:%@:%ld:%d:%@%@",mode==12?@"angle":@[@"path",@"arcs",@"total"][pathMode.selectedSegment],(long)opt,(long)pathDir.indexOfSelectedItem,gap.stringValue,(long)precision.indexOfSelectedItem,fonts[font.indexOfSelectedItem],ink,extra)];return;
 }
 if(mode==4||mode==5){
   NSArray*corners=@[@"ur",@"ul",@"lr",@"ll",@"all"];
   [self execute:F(@"CDRBOX1:radial:%@:%@:%@:%ld:%d:%@",mode==4?@"rad":@"dia",corners[corner.indexOfSelectedItem],gap.stringValue,(long)precision.indexOfSelectedItem,fonts[font.indexOfSelectedItem],ink)];return;
 }
 [self execute:F(@"CDRBOX1:measure:%@:%@:%@:%ld:%d:%@",scope.indexOfSelectedItem?@"each":@"total",directions[axis.indexOfSelectedItem],gap.stringValue,(long)precision.indexOfSelectedItem,fonts[font.indexOfSelectedItem],ink)];
}
