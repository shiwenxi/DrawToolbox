- (void)buildShell{
 shell=[[Surface alloc]initWithFrame:RECT(0,0,openWidth,550)];panel.contentView=shell;
 tone(shell,@"EFF9F3",14);shell.layer.borderColor=uiColor(@"B9D4C7").CGColor;shell.layer.borderWidth=1;
 rootView=[[Surface alloc]initWithFrame:RECT(rail,0,W,550)];[shell addSubview:rootView];tone(rootView,bg,0);
 topStrip=[[Surface alloc]initWithFrame:RECT(0,0,openWidth,39)];[shell addSubview:topStrip];tone(topStrip,@"EFF9F3",0);
 label(topStrip,@"⠿",RECT(10,8,22,23),18,soft,.3).toolTip=@"拖动面板";
 label(topStrip,@"绘图工具箱",RECT(38,9,96,24),15,white,.48);
 label(topStrip,toolboxVersion(),RECT(126,11,90,18),12,mint,.3);
 pin=key(topStrip,RECT(289,5,30,29),@"",@"pin.fill",self,@selector(pin:),@"EFF9F3",mint);
 pin.toolTip=@"切换悬浮置顶";

 toggle=key(topStrip,RECT(323,5,30,29),@"",@"chevron.up",self,@selector(toggle:),@"EFF9F3",white);
 toggle.toolTip=@"收起为小条";
 hostBar=[[Surface alloc]initWithFrame:RECT(14,43,324,31)];[rootView addSubview:hostBar];tone(hostBar,@"EAF5EF",9);
 hostPicker=popup(hostBar,3,2,116,@[@"自动跟随",@"CDR",@"Illustrator",@"Photoshop"],0,self);hostPicker.action=@selector(route:);
 hostLabel=label(hostBar,@"",RECT(122,7,193,18),12,mint,.22);hostLabel.alignment=NSTextAlignmentRight;
 railView=[[Surface alloc]initWithFrame:RECT(0,39,rail,380)];[shell addSubview:railView];
 mini=[[Surface alloc]initWithFrame:RECT(0,0,miniWidth,miniH)];[shell addSubview:mini];mini.hidden=YES;
 label(mini,@"⠿",RECT(3,5,16,20),15,soft,.3).toolTip=@"拖动小工具条";
 NSArray *titles=@[@"标注",@"配色",@"条码",@"字体",@"拼板",@"设置",@"对比",@"白墨",@"信息栏"],*tips=@[@"标尺、R 角、直径、角度和路径",@"配色、统计和画板底色",@"商品条码与二维码",@"找字体",@"印铁套版与余料补拼",@"设置和皮肤中心",@"新旧稿件对比",@"Photoshop 白墨与光油",@"生产信息栏与客户确认"];
 NSArray *symbols=@[@"ruler",@"swatchpalette",@"barcode",@"magnifyingglass",@"rectangle.split.2x2",@"gearshape",@"rectangle.on.rectangle",@"drop",@"doc.text"];
 SEL actions[]={@selector(measureGroup:),@selector(colorGroup:),@selector(barcodes:),@selector(openType:),@selector(boardPage:),@selector(help:),@selector(comparePage:),@selector(inkPage:),@selector(proofPage:)};
 for(int i=0;i<9;i++){
  RailKey*b=[[RailKey alloc]initWithFrame:RECT(4,7+57*i,rail-8,51)];
  b.caption=titles[i];b.target=self;b.action=actions[i];b.bordered=NO;b.toolTip=tips[i];b.tag=i;
  b.symbol=[[NSImage imageWithSystemSymbolName:symbols[i] accessibilityDescription:titles[i]]imageWithSymbolConfiguration:[NSImageSymbolConfiguration configurationWithPointSize:18 weight:NSFontWeightMedium]];
  [b setAccessibilityLabel:titles[i]];[railView addSubview:b];
  nav[i]=b;__weak Controller*w=self;b.reorder=^(NSInteger a,NSInteger z){[w orderRail:a to:z];};b.toolTip=F(@"%@ · 拖动排序，右键恢复",tips[i]);
  NSButton*quick=quickKeys[i]=key(mini,RECT(22+i*60,3,56,24),titles[i],nil,self,actions[i],@"EFF9F3",white);quick.toolTip=tips[i];
  paint(quick,titles[i],@"EFF9F3",white,i==8?11:13);
 }
 [self orderRail:-1 to:0];
 miniPin=key(mini,RECT(399,3,26,24),@"",@"pin.fill",self,@selector(pin:),@"EFF9F3",mint);miniPin.toolTip=pin.toolTip;

 key(mini,RECT(432,3,28,24),@"",@"chevron.down",self,@selector(toggle:),@"DAEDE3",mint).toolTip=@"展开上次使用的面板";
 stick=YES;
}
- (void)layoutShell:(NSInteger)n height:(CGFloat)height previous:(NSInteger)old{
 logicalHeight=height;BOOL small=n==0;
 if(old&&small)lastPage=old==8?7:old;
 if(!old&&n){foldOrigin=NSMakePoint(panel.frame.origin.x,NSMaxY(panel.frame));rememberFold=YES;}
 NSRect f=panel.frame;
 NSPoint anchor=NSMakePoint(f.origin.x,NSMaxY(f));
 if(old&&rememberFold&&NSEqualPoints(anchor,openOrigin))anchor=foldOrigin;
 else if(old&&rememberFold)foldOrigin=anchor;
 if(small)rememberFold=NO;
 [panel makeFirstResponder:nil];
 mini.hidden=!small;rootView.hidden=topStrip.hidden=railView.hidden=hostBar.hidden=small;
 hostPicker.hidden=hostLabel.hidden=small;
 shell.layer.cornerRadius=small?9:14;
 // Apply the final frames only once in place:top:height:. Intermediate
 // page-sized frames used to squeeze the sidebar while switching panels.
 if(!small)height=ceil((height-39)*(openWidth-rail)/W)+39;
 [CATransaction begin];[CATransaction setDisableActions:YES];
 int active=!subMeasure.hidden?0:!subColor.hidden?1:!subCode.hidden?2:n==10?3:n==15?4:(n==3||n==11)?5:n>=17?n-11:-1;
 for(int i=0;i<9;i++){
   tone(nav[i],active==i?mint:@"EFF9F3",8);
   nav[i].ink=uiColor(active==i?@"FFFFFF":soft);nav[i].needsDisplay=YES;
 }
 [CATransaction commit];
 if(n==10){
   if(!finder){finder=[TypeFinder new];__weak Controller*w=self;finder.targetPID=^int{Controller*strong=w;return strong?strong->hostApp.processIdentifier:0;};finder.forCorel=^BOOL{Controller*strong=w;return strong&&strong->hostKind==1;};finder.applyTarget=^(NSString*ps){[w applyType:ps];};finder.readTarget=^{[w readType];};panel.clip=^{[w pasteType];};}
   [finder openIn:rootView panel:panel];
 }
 if(finder)finder->page.hidden=n!=10;
 panel.typeActive=n==10;
 [self place:anchor.x top:anchor.y height:height];
 if(!small)openOrigin=NSMakePoint(panel.frame.origin.x,NSMaxY(panel.frame));
}
- (void)pasteType{if(mode==10)[finder pastePic:nil];}
