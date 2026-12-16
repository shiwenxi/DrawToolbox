- (void)buildMeasure{
 Surface*v=measureView; kindTitle=label(v,@"标尺设置",RECT(16,13,134,23),16,white,.38);
 label(v,@"静态矢量  ·  mm",RECT(222,17,122,18),12,soft,.1);
 diagram=[[Diagram alloc]initWithFrame:RECT(16,45,320,110)];tone(diagram,@"1D2227",9);[v addSubview:diagram];
 scopeTitle=label(v,@"范围",RECT(17,170,70,19),12,soft,0);
 axisTitle=label(v,@"方向",RECT(181,170,70,19),12,soft,0);
 scope=popup(v,13,189,159,@[@"整体外框",@"逐个标注"],[PREF doubleForKey:@"scope"],self);
 axis=popup(v,177,189,162,@[@"宽和高",@"仅宽度",@"仅高度"],[PREF doubleForKey:@"axes"],self);
 corner=popup(v,13,189,159,@[@"右上角",@"左上角",@"右下角",@"左下角",@"全部圆角"],[PREF doubleForKey:@"corner"],self);
 hint=label(v,@"",RECT(181,191,160,23),12,soft,0);
 runBtn=key(v,RECT(16,361,320,35),@"标注宽高",nil,self,@selector(measure:),mint,@"102D25");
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
- (void)measure:(id)sender{
 [panel makeFirstResponder:nil];Ink4 v;if(!readInk(inkEntry.stringValue,&v)){[self message:@"请输入 C/M/Y/K，例如 0/51/29/25。"];return;}[self settings:nil];
 if(!same(gap.stringValue,[PREF stringForKey:@"gap"])){[self message:@"请将间距改为 1 至 500 毫米。"];return;}
 NSArray*directions=@[@"wh",@"w",@"h"];const int fonts[]={0,8,12,18,24,36,48,72,120,240};
 if(mode==4||mode==5){
   NSArray*corners=@[@"ur",@"ul",@"lr",@"ll",@"all"];
   [self execute:F(@"CDRBOX1:radial:%@:%@:%@:%ld:%d:%@",mode==4?@"rad":@"dia",corners[corner.indexOfSelectedItem],gap.stringValue,(long)precision.indexOfSelectedItem,fonts[font.indexOfSelectedItem],ink)];return;
 }
 [self execute:F(@"CDRBOX1:measure:%@:%@:%@:%ld:%d:%@",scope.indexOfSelectedItem?@"each":@"total",directions[axis.indexOfSelectedItem],gap.stringValue,(long)precision.indexOfSelectedItem,fonts[font.indexOfSelectedItem],ink)];
}
