- (void)buildColor{
 const int widths[]={70,44,68,68,54};
 int left=16;
 for(int i=0;i<5;i++){
   NSButton*b=key(colorView,RECT(left,8,widths[i],29),libraryNames()[i],nil,self,@selector(openBook:),cell,white);
   b.tag=i;libraries[i]=b;left+=widths[i]+4;
 }
 label(colorView,@"预览 ICC",RECT(16,49,66,19),12,soft,.2);
 NSMutableArray*files=[NSMutableArray array],*names=[NSMutableArray array];
 NSString*saved=[PREF stringForKey:@"previewICC"];
 NSInteger chosen=0;
 for(int i=0;i<profileFiles().count;i++){
   NSString*file=profileFiles()[i];
   NSColorSpace*space=loadPress(file);if(!space)continue;
   if(same(saved,file))chosen=files.count;
   [files addObject:file];[names addObject:space.localizedName?:file];
 }
 if(!files.count){[files addObject:@"generic"];[names addObject:@"系统通用 CMYK"];}
 pressFiles=files;pressSpace=loadPress(files[chosen])?:[NSColorSpace genericCMYKColorSpace];
 pressMenu=popup(colorView,80,44,259,names,chosen,self);
 pressMenu.action=@selector(switchProfile:);pressMenu.toolTip=@"请选择与 CDR 文档相同的 CMYK 配置。用于预览和屏幕吸色。";
 Surface*body=[[Surface alloc]initWithFrame:RECT(0,73,352,494)];[colorView addSubview:body];
 seedView=[[Surface alloc]initWithFrame:RECT(0,0,352,50)];[body addSubview:seedView];
 pageView=[[Surface alloc]initWithFrame:RECT(0,0,352,50)];[body addSubview:pageView];
 pageLabel=label(pageView,@"",RECT(16,16,102,20),11,soft,.2);
 key(pageView,RECT(120,10,47,31),@"上页",nil,self,@selector(previousPage:),cell,white);
 key(pageView,RECT(172,10,47,31),@"下页",nil,self,@selector(nextPage:),cell,white);
 Surface*v=seedView;
 label(v,@"主色",RECT(16,16,29,20),12,white,.3);
 seedKey=proofButton(v,RECT(44,10,23,32),self,@selector(well:));[seedKey setAccessibilityLabel:@"打开系统调色板"];
 seedEntry=entry(v,RECT(70,10,114,32),bookCode(seedPlate,1),self,@selector(search:));
 seedEntry.font=[NSFont monospacedSystemFontOfSize:10 weight:.2];seedEntry.toolTip=@"按 C/M/Y/K 顺序输入百分比，例如 0/51/29/25";
 NSButton*obj=key(body,RECT(188,10,64,32),@"取对象色",nil,self,@selector(pickObject:),cell,white);
 obj.toolTip=@"读取选中对象的颜色并自动查色，CDR 会使用剪贴板";
 NSButton*drop=key(body,RECT(256,10,38,32),@"吸色",nil,self,@selector(sample:),cell,white);
 drop.toolTip=@"吸取屏幕颜色并自动查色";
 key(v,RECT(298,10,38,32),@"查色",nil,self,@selector(search:),mint,@"FFFFFF");
 objectColorKey=obj;sampleColorKey=drop;
 v=body;
 for(int j=0;j<4;j++){
   double y=55+j*72;
   rowNames[j]=label(v,@"",RECT(16,y,220,18),12,white,.25);
   sourceLabels[j]=label(v,@"本地",RECT(245,y,89,18),11,soft,0);sourceLabels[j].alignment=2;
   for(int i=0;i<5;i++){
     int n=j*5+i;NSButton*b=proofButton(v,RECT(16+65*i,y+22,60,41),self,@selector(selectColor:));b.tag=n;schemeButtons[n]=b;
   }
 }
 rule(v,348);
 choiceBtn=proofButton(v,RECT(16,361,106,30),self,@selector(copyPlate:));choiceBtn.toolTip=@"复制当前 CMYK 数值";
 chosenLabel=label(v,@"",RECT(128,367,205,19),12,soft,.14);
 NSButton*fillKey=key(v,RECT(16,399,320,42),@"填充选中图形",nil,self,@selector(fill:),mint,@"FFFFFF");
 paint(fillKey,@"填充选中图形",mint,@"FFFFFF",15);
 key(v,RECT(16,449,109,32),@"插入本组色卡",nil,self,@selector(insertPalette:),cell,white);
 key(v,RECT(131,449,109,32),@"用选色作主色",nil,self,@selector(reseed:),cell,white);
 key(v,RECT(246,449,90,32),@"SVG（RGB）",nil,self,@selector(svg:),cell,white);
 [self setMainInk:seedPlate];
}
- (void)well:(id)sender{
 choosingInk=sender==inkKey;
 NSColorPanel*p=[NSColorPanel sharedColorPanel];p.showsAlpha=NO;p.continuous=choosingInk;
 [p setTarget:nil];[p setMode:2];p.color=proofColor(pressSpace,choosingInk?measurePlate:seedPlate);[p setTarget:self];[p setAction:@selector(wellChanged:)];[p setLevel:4];[APP activateIgnoringOtherApps:YES];[p makeKeyAndOrderFront:nil];
}
- (void)wellChanged:(NSColorPanel*)p{
 Ink4 value;if(!sampledInk(p.color,pressSpace,&value)){[self message:@"此颜色无法转换到当前 CMYK 配置。"];return;}
 if(choosingInk){inkEntry.stringValue=bookCode(value,1);[self settings:p];}else{[self setMainInk:value];}
}
- (void)sample:(id)s{
 sampler=[NSColorSampler new];[sampler showSamplerWithSelectionHandler:^(NSColor*c){
   if(c){
     Ink4 v;
     if(sampledInk(c,self->pressSpace,&v)){
       [self setMainInk:v];[self message:F(@"已按屏幕颜色更新配色 · %@",bookCode(v,2))];
     }else [self message:@"无法转换吸取的颜色，请检查 ICC 配置。"];
   }
   self->sampler=nil;
 }];
}
- (void)search:(id)s{
 Ink4 v;if(!readInk(seedEntry.stringValue,&v)){[self message:@"请按 C/M/Y/K 输入 0–100，例如 0/51/29/25。"];return;}[self setMainInk:v];
}
- (NSString*)outputInk:(int)row index:(int)i style:(int)style{
 return bookCode(plates[row][i],style);
}
- (NSString*)rowName:(int)j{
 if(!library)return descriptions()[j];
 return [NSString stringWithUTF8String:books[library-1][4*pageFor[library]+j].name];
}
- (void)drawColors{
 for(int m=0;m<4;m++){
   NSString*name=[self rowName:m];
   rowNames[m].stringValue=F(@"%@   ·   CMYK",name);
   sourceLabels[m].stringValue=library?F(@"%02ld / 12",(long)(pageFor[library]*4+m+1)):@"本地推荐";
   for(int k=0;k<5;k++){
     ProofKey*b=(ProofKey*)schemeButtons[m*5+k];
     paintProof(b,proofColor(pressSpace,plates[m][k]),[self outputInk:m index:k style:1],8.5);
     b.toolTip=F(@"%@ · %@",name,[self outputInk:m index:k style:2]);[b setAccessibilityLabel:b.toolTip];
     b.markedSwatch=(m==selectedRow&&k==selectedIndex);
     b.needsDisplay=YES;
   }
 }
 paintProof(choiceBtn,proofColor(pressSpace,plates[selectedRow][selectedIndex]),@"复制 CMYK",12);
 chosenLabel.stringValue=[self outputInk:(int)selectedRow index:(int)selectedIndex style:2];
 chosenLabel.toolTip=F(@"%@ · CMYK 百分比",[self rowName:(int)selectedRow]);
}
- (void)loadPage{
 objectColorKey.frame=library?RECT(224,10,67,32):RECT(188,10,64,32);
 sampleColorKey.frame=library?RECT(296,10,40,32):RECT(256,10,38,32);
 [self layoutTools];
 seedView.hidden=library!=0;pageView.hidden=library==0;
 selectedRow=0;selectedIndex=0;
 for(int i=0;i<5;i++)paint(libraries[i],libraryNames()[i],i==library?mint:cell,i==library?@"FFFFFF":white,12);
 if(library)pageLabel.stringValue=F(@"%@ · %ld/3",libraryNames()[library],(long)pageFor[library]+1);
 for(int j=0;j<4;j++){
   NSArray*local=library?nil:fallback(seed,j);
   for(int i=0;i<5;i++)plates[j][i]=library?books[library-1][pageFor[library]*4+j].inks[i]:(i==0?seedPlate:localInk(local[i]));
 }
 [self refreshProof];
 if(status&&mode==2)status.stringValue=@"CMYK 百分比 · 填充和插入色卡均使用四色";
}
- (void)refreshProof{
 for(int j=0;j<4;j++){
   NSMutableArray*p=[NSMutableArray array];
   for(int i=0;i<5;i++)[p addObject:proofHex(pressSpace,plates[j][i])];
   palettes[j]=p;
 }
 paintProof(seedKey,proofColor(pressSpace,seedPlate),@"",12);
 [self drawColors];
}
- (void)switchProfile:(NSPopUpButton*)popup{
 NSInteger i=popup.indexOfSelectedItem;if(i<0||i>=pressFiles.count)return;
 NSColorSpace*space=loadPress(pressFiles[i]);
 if(!space){[self message:@"无法打开此 ICC，请选择其他配置。"];return;}
 pressSpace=space;[PREF setObject:pressFiles[i] forKey:@"previewICC"];
 [self refreshProof];[self refreshMeasureProof];[self message:@"已更新预览，填充和色卡的 CMYK 数值不变。"];
}
- (void)openBook:(NSButton*)b{pickTicket++;library=b.tag;[self loadPage];}
- (void)previousPage:(id)s{pageFor[library]=(pageFor[library]+2)%3;[self loadPage];}
- (void)nextPage:(id)s{pageFor[library]=(pageFor[library]+1)%3;[self loadPage];}
- (void)setMainInk:(Ink4)value{
 seedPlate=value;seed=proofHex(pressSpace,seedPlate);
 [PREF setObject:bookCode(seedPlate,0) forKey:@"seedCMYK"];seedEntry.stringValue=bookCode(seedPlate,1);
 pickTicket++;library=0;[self loadPage];
}
- (void)selectColor:(NSButton*)b{selectedRow=b.tag/5;selectedIndex=b.tag%5;[self drawColors];}
- (void)reseed:(id)s{[self setMainInk:plates[selectedRow][selectedIndex]];}
- (void)copyPlate:(id)s{NSString*data=bookCode(plates[selectedRow][selectedIndex],1);[self message:copyText(data)?F(@"已复制 CMYK %@",data):@"复制失败。"];}
- (void)pickObject:(id)s{
 if(busy)return;
 [self execute:@"CDRBOX1:pick"];
}
- (void)waitForInk:(NSInteger)change attempt:(int)n ticket:(NSInteger)t{
 if(t!=pickTicket)return;
 NSPasteboard*p=[NSPasteboard generalPasteboard];
 if(p.changeCount!=change){
   NSString*value=[p stringForType:@"public.utf8-plain-text"];Ink4 v;
   if(readInk(value,&v)){
     if(mixPicking){mixPicking=NO;[self showMix:v];[self message:@"已读入对象色，选区改变后需要重新统计。"];return;}
     [self setMainInk:v];if(mode==2)[self message:F(@"已按对象颜色更新配色 · %@",bookCode(v,2))];return;
   }
 }
 if(n<=0){if(mode==2||mixPicking)[self message:@"未收到对象颜色，请确认选中单个纯色图形。"];return;}
 after(.12,^{[self waitForInk:change attempt:n-1 ticket:t];});
}
- (void)fill:(id)s{[self execute:F(@"CDRBOX1:fill:%@",[self outputInk:(int)selectedRow index:(int)selectedIndex style:0])];}
- (void)insertPalette:(id)s{
 NSString*request=@"CDRBOX1:swatches";
 for(int i=0;i<5;i++)request=F(@"%@:%@",request,[self outputInk:(int)selectedRow index:i style:0]);
 [self execute:request];
}
- (void)svg:(id)s{
 NSString*doc=@"<svg xmlns='http://www.w3.org/2000/svg' width='130mm' height='24mm' viewBox='0 0 130 24'>";
 for(int i=0;i<5;i++){NSString*h=palettes[selectedRow][i];doc=F(@"%@<g transform='translate(%d,0)'><rect width='24' height='16' fill='#%@'/><text y='21' font-size='2.6' font-family='Arial'>%@</text></g>",doc,i*26,h,bookCode(plates[selectedRow][i],1));}
 NSSavePanel*save=[NSSavePanel savePanel];save.nameFieldStringValue=F(@"配色-%@.svg",[self rowName:(int)selectedRow]);
 panel.level=0;if([save runModal]==1)[self message:[F(@"%@</svg>",doc) writeToURL:save.URL atomically:YES encoding:4 error:NULL]?@"SVG 为 RGB 预览。CMYK 请用插入本组色卡。":@"保存失败，请检查文件夹权限。"];
 panel.level=stick?3:0;
}
