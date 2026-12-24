- (void)buildMixer{
 Surface*v=mixer=[[Surface alloc]initWithFrame:RECT(0,H,W,436)];[rootView addSubview:v];
 groundInk=(Ink4){0,40,20,0};readInk([PREF stringForKey:@"groundCMYK"],&groundInk);
 mixTitle=label(v,@"",RECT(16,11,219,24),16,white,.4);
 mixBack=key(v,RECT(240,8,96,28),@"返回统计",nil,self,@selector(backMix:),cell,white);
 originChip=proofButton(v,RECT(16,47,143,50),self,@selector(resetMix:));
 label(v,@"→",RECT(168,60,20,24),17,soft,.3);
 resultChip=proofButton(v,RECT(193,47,143,50),self,@selector(mixRow:));
 mixInfo=label(v,@"",RECT(16,103,143,20),12,soft,.15);
 mixResultLabel=label(v,@"",RECT(193,103,143,20),12,soft,.15);
 for(int i=0;i<4;i++){
   int y=131+i*36;
   label(v,@[@"C",@"M",@"Y",@"K"][i],RECT(18,y+5,19,21),14,@[@"007399",@"B72569",@"876100",@"23392D"][i],.4);
   NSSlider*b=sliders[i]=[[PanelSlider alloc]initWithFrame:RECT(40,y+3,226,24)];
   b.minValue=0;b.maxValue=100;b.continuous=YES;b.tag=i;b.target=self;b.action=@selector(slideMix:);[v addSubview:b];
   channels[i]=entry(v,RECT(275,y,61,29),@"0",self,@selector(typeMix:));
 }
 key(v,RECT(16,281,100,30),@"屏幕吸色",nil,self,@selector(sampleMix:),cell,white);
 key(v,RECT(123,281,100,30),@"取对象色",nil,self,@selector(objectMix:),cell,white);
 pickRow=key(v,RECT(230,281,106,30),@"从统计选色",nil,self,@selector(mixRow:),cell,white);
 mixPalette=popup(v,14,318,324,@[@"配色库"],0,self);mixPalette.action=@selector(paletteMix:);
 mixHint=label(v,@"",RECT(16,355,320,21),12,mint,.2);
 groundLock=[Key checkboxWithTitle:@"填充后锁定" target:self action:@selector(toggleGroundLock:)];
 groundLock.frame=RECT(224,352,112,26);groundLock.state=![PREF boolForKey:@"groundUnlocked451"];
 groundLock.toolTip=@"只影响下一次填充的底色";[v addSubview:groundLock];
 commitMix=key(v,RECT(16,383,320,40),@"",nil,self,@selector(commitMix:),mint,@"FFFFFF");
}
- (void)toggleGroundLock:(id)s{
 [PREF setBool:!groundLock.state forKey:@"groundUnlocked451"];
 paint(commitMix,groundLock.state?@"填充画板底色并锁定":@"填充画板底色（不锁定）",mint,@"FFFFFF",14);
}
- (long)mixCount{
 NSInteger part=partMenu.indexOfSelectedItem;
 return auditChoice?(part==2?0:[auditChoice[2] integerValue])+(part==1?0:[auditChoice[3] integerValue]):0;
}
- (void)showMix:(Ink4)v{
 mixInk=v;
 int values[]={v.c,v.m,v.y,v.k};
 for(int i=0;i<4;i++){sliders[i].doubleValue=values[i];channels[i].stringValue=F(@"%d",values[i]);}
 paintProof(resultChip,proofColor(pressSpace,v),bookCode(v,1),13);
 if(mode==8){
   targetInk=bookCode(v,1);
   mixHint.stringValue=F(@"%@ · %@ · 最多 %ld 处",areaMenu.titleOfSelectedItem,partMenu.titleOfSelectedItem,[self mixCount]);
 }else mixHint.stringValue=@"按画板尺寸铺满并置底";
 paint(commitMix,mode==9?(groundLock.state?@"填充画板底色并锁定":@"填充画板底色（不锁定）"):@"确认替换",mint,@"FFFFFF",14);
}
- (void)resetMix:(id)s{
 Ink4 v={0,40,20,0};if(mode==8&&auditChoice)readInk(auditChoice[1],&v);[self showMix:v];
}
- (void)prepareMix{
 BOOL bgMode=mode==9;groundLock.hidden=!bgMode;mixHint.frame=RECT(16,355,bgMode?200:320,21);
 [self layoutTools];
 mixTitle.stringValue=bgMode?@"填充画板底色":@"批量替换";
 paint(mixBack,bgMode?@"默认粉色":@"返回统计",cell,white,12);
 paint(pickRow,bgMode?@"使用主色":@"从统计选色",cell,white,12);
 mixInfo.stringValue=bgMode?@"默认粉色":@"原色";
 mixResultLabel.stringValue=bgMode?@"当前底色":@"替换为";
 Ink4 v={0,40,20,0};if(!bgMode&&auditChoice)readInk(auditChoice[1],&v);
 paintProof(originChip,proofColor(pressSpace,v),bookCode(v,1),13);
 if(bgMode)v=groundInk;else readInk(targetInk,&v);
 [self showMix:v];
 [mixPalette removeAllItems];[mixPalette addItemsWithTitles:@[bgMode?@"配色库 · 选择色样…":((auditChoice&&[auditChoice[5] length])?@"选择相近色或配色库色样…":@"从配色库选择目标色…"),@"当前配色选中的颜色"]];
 for(int i=0;i<20;i++)[mixPalette addItemsWithTitles:@[F(@"%d · %@   %@",i+1,[self rowName:i/5],bookCode(plates[i/5][i%5],1))]];
 if(!bgMode&&[auditChoice[5] length]){
  [mixPalette insertItemWithTitle:F(@"相近色 · %@",auditChoice[5]) atIndex:1];
  [mixPalette itemAtIndex:1].tag=469;
 }
 [mixPalette selectItemAtIndex:0];
 [self message:bgMode?@"重复填充只更新本工具箱创建的底色。":@"调整目标色后直接确认，锁定项会跳过。"];
}
- (void)backMix:(id)s{if(mode==9)[self resetMix:nil];else [self display:7];}
- (void)paletteMix:(id)s{
 BOOL near=mode==8&&[mixPalette itemAtIndex:1].tag==469;
 if(near&&mixPalette.indexOfSelectedItem==1){
  Ink4 v;if(readInk(auditChoice[5],&v))[self showMix:v];[mixPalette selectItemAtIndex:0];return;
 }
 int i=(int)mixPalette.indexOfSelectedItem-(near?3:2);
 if(i>=0&&i<20)[self showMix:plates[i/5][i%5]];
 else if(i==-1)[self showMix:plates[selectedRow][selectedIndex]];
 [mixPalette selectItemAtIndex:0];
}
- (void)mixRow:(id)s{
 if(mode==9){[self showMix:seedPlate];return;}
 [self display:7];chooseDestination=YES;[self renderAudit];
 [self message:@"点列表内的目标色，原色保持不变。再点批量替换取消。"];
}
- (void)slideMix:(NSSlider*)s{
 [panel makeFirstResponder:nil];
 [self showMix:(Ink4){round(sliders[0].doubleValue),round(sliders[1].doubleValue),round(sliders[2].doubleValue),round(sliders[3].doubleValue)}];
}
- (BOOL)syncMix{
 [panel makeFirstResponder:nil];Ink4 v;
 if(!readInk(F(@"%@/%@/%@/%@",channels[0].stringValue,channels[1].stringValue,channels[2].stringValue,channels[3].stringValue),&v)){
   [self message:@"每个通道请输入 0 到 100 的整数。"];return NO;
 }
 if(!same(bookCode(v,1),bookCode(mixInk,1)))[self showMix:v];
 return YES;
}
- (void)typeMix:(id)s{[self syncMix];}
- (void)sampleMix:(id)s{
 NSInteger current=mode;
 sampler=[NSColorSampler new];[sampler showSamplerWithSelectionHandler:^(NSColor*c){
   Ink4 v;if(c&&self->mode==current&&sampledInk(c,self->pressSpace,&v))[self showMix:v];
   self->sampler=nil;
 }];
}
- (void)objectMix:(id)s{
 if(busy||setupTask)return;
 [self execute:@"CDRBOX1:pick"];
 if(mixPicking&&(!readyKey||same(choice(),@"手动")||!CGPreflightPostEventAccess()))
   [self waitForInk:[NSPasteboard generalPasteboard].changeCount attempt:200 ticket:pickTicket];
}
- (void)commitMix:(id)s{
 if(![self syncMix])return;
 if(mode==9){
   groundInk=mixInk;[PREF setObject:bookCode(mixInk,0) forKey:@"groundCMYK"];
   [self requestAudit:@"ground" extra:F(@":%@:%d",bookCode(mixInk,0),groundLock.state?1:0)];return;
 }
 if(mode!=8||!auditChoice||!auditHash)return;
 if([auditChoice[0] hasPrefix:@"C"]&&same(auditChoice[1],bookCode(mixInk,1))){[self message:@"原色和目标色相同，请先调整颜色。"];return;}
 [self requestAudit:@"replace" extra:F(@"%@:%@",[self auditMatch],bookCode(mixInk,0))];
}
