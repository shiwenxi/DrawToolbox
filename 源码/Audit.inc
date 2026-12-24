// Each result row holds source identity, print preview, fill and outline counts,
// preflight category and the closest CMYK candidate (if any).
- (void)auditToggle:(id)sender{[self display:mode==7?0:7];}
- (void)buildAudit{
 Surface*v=auditPage=[[Surface alloc]initWithFrame:RECT(0,H+40,W,441)];[rootView addSubview:v];
 label(v,@"智能色彩统计",RECT(16,12,114,22),15,white,.4);
 areaMenu=popup(v,126,7,111,@[@"选中对象",@"当前页面",@"全部页面"],1,self);areaMenu.action=@selector(clearAudit:);
 key(v,RECT(242,7,94,30),@"统计",nil,self,@selector(scanAudit:),mint,@"FFFFFF");
 overview=label(v,@"",RECT(16,45,320,19),12,mint,.2);
 countsLabel=label(v,@"",RECT(16,66,320,18),11,soft,.1);
 filterMenu=popup(v,14,87,148,@[@"全部颜色",@"相近色 ≤ 3 点",@"RGB 颜色",@"四色黑等混色黑",@"总墨量 > 300%",@"专色"],0,self);
 filterMenu.action=@selector(filterAudit:);
 key(v,RECT(174,86,39,27),@"‹",nil,self,@selector(prevBatch:),cell,white);
 auditPageNo=label(v,@"",RECT(214,91,81,20),12,white,.2);auditPageNo.alignment=1;
 key(v,RECT(296,86,40,27),@"›",nil,self,@selector(nextBatch:),cell,white);
 label(v,@"色样",RECT(18,120,30,19),11,soft,.18);
 label(v,@"C / M / Y / K",RECT(81,120,93,19),11,soft,.18);
 label(v,@"填充 / 轮廓",RECT(197,120,78,19),11,soft,.18);
 label(v,@"提醒",RECT(282,120,45,19),11,soft,.18);
 for(int i=0;i<6;i++){
   int y=142+i*32;
   chips[i]=proofButton(v,RECT(16,y,32,28),self,@selector(chooseAudit:));
   lines[i]=key(v,RECT(53,y,283,28),@"",nil,self,@selector(chooseAudit:),cell,white);
   chips[i].tag=lines[i].tag=i;
 }
 emptyLabel=label(v,@"",RECT(16,219,320,24),13,soft,.2);emptyLabel.alignment=1;
 detailLabel=label(v,@"",RECT(16,338,320,20),11,mint,.15);
 partMenu=popup(v,14,360,116,@[@"填充和轮廓",@"仅填充",@"仅轮廓"],0,self);partMenu.action=@selector(renderPart:);
 selectBtn=key(v,RECT(134,359,98,30),@"选中同色",nil,self,@selector(selectAudit:),cell,white);
 key(v,RECT(238,359,98,30),@"用作主色",nil,self,@selector(seedAudit:),cell,white);
 key(v,RECT(16,397,154,32),@"批量替换…",nil,self,@selector(replaceAudit:),mint,@"FFFFFF");
 key(v,RECT(177,397,159,32),@"插入本页色卡",nil,self,@selector(cardsAudit:),cell,white);
}
- (void)renderPart:(id)s{}
- (void)clearAudit:(id)s{
 chooseDestination=NO;pickTicket++;auditRows=nil;auditHash=nil;summaryText=nil;
 [filterMenu selectItemAtIndex:0];[self filterAudit:nil];
}
- (void)filterAudit:(id)s{
 NSInteger f=filterMenu.indexOfSelectedItem;
 NSMutableArray*out=[NSMutableArray array];
 for(int i=0;i<auditRows.count;i++){
   NSArray*r=auditRows[i];
   if(!f||(f==1&&[r[5] length])||(f==2&&[r[0] hasPrefix:@"R"])||
      (f==3&&[r[4] hasPrefix:@"混色黑"])||(f==4&&[r[6] integerValue]>300)||
      (f==5&&[r[0] hasPrefix:@"S"]))[out addObject:r];
 }
 visibleRows=out;batchIndex=0;[self chooseAudit:nil];
}
- (void)chooseAudit:(NSButton*)s{
 NSInteger pos=batchIndex*6+(s?s.tag:0);
 if(chooseDestination){
   if(!s){[self renderAudit];return;}
   if(pos<visibleRows.count){targetInk=visibleRows[pos][1];[self display:8];}
   return;
 }
 auditChoice=pos<visibleRows.count?visibleRows[pos]:nil;
 targetInk=auditChoice?auditChoice[1]:@"";
 [self renderAudit];
}
- (void)prevBatch:(id)s{if(batchIndex>0){batchIndex--;[self chooseAudit:nil];}}
- (void)nextBatch:(id)s{if((batchIndex+1)*6<visibleRows.count){batchIndex++;[self chooseAudit:nil];}}
- (void)renderAudit{
 overview.stringValue=summaryText?:@"选择统计范围，点「统计」读取画布";
 countsLabel.stringValue=auditRows?F(@"共 %lu 色   ·   筛选后 %lu 色   ·   按使用次数排序",auditRows.count,visibleRows.count):@"统计纯色填充与轮廓，组内图形分别计算";
 auditPageNo.stringValue=F(@"%ld / %lu",visibleRows.count?batchIndex+1:0,(visibleRows.count+5)/6);
 emptyLabel.hidden=visibleRows.count>0;
 emptyLabel.stringValue=auditRows?@"此范围内没有匹配的颜色":@"统计结果会显示在这里";
 for(int i=0;i<6;i++){
   int ix=batchIndex*6+i;
   lines[i].hidden=chips[i].hidden=ix>=visibleRows.count;
   if(ix>=visibleRows.count)continue;
   NSArray*r=visibleRows[ix];Ink4 v={0};readInk(r[1],&v);
   ((ProofKey*)chips[i]).markedSwatch=r==auditChoice;
   paintProof(chips[i],proofColor(pressSpace,v),@"",12);
   NSString*t=F(@"%-15s %4ld / %-4ld  %@",[r[1] UTF8String],[r[2] integerValue],[r[3] integerValue],r[4]);
   NSString*fg=r==auditChoice?mint:white;
   paint(lines[i],t,r==auditChoice?@"CDEBDD":cell,fg,11);
   lines[i].attributedTitle=[[NSAttributedString alloc]initWithString:t attributes:@{@"NSColor":C(fg),@"NSFont":[NSFont monospacedSystemFontOfSize:11 weight:.2]}];
   lines[i].toolTip=F(@"原色 %@ · CMYK %@ · 总墨量 %@%%",r[0],r[1],r[6]);
 }
 BOOL near=auditChoice&&[auditChoice[5] length];
 selectBtn.enabled=hostKind!=3&&auditChoice&&auditHash;
 detailLabel.stringValue=chooseDestination?F(@"选择目标色　·　原色 %@",auditChoice[1]):!auditChoice?@"":F(@"%@   ·   总墨量 %@%%%@",[auditChoice[0] hasPrefix:@"C"]?@"CMYK":auditChoice[0],auditChoice[6],near?F(@"   ·   相近 %@",auditChoice[5]):@"");
}
- (BOOL)receiveAudit:(NSString*)text{
 NSArray*d=[text componentsSeparatedByString:@";"];
 if(d.count<2||!same(d[0],auditToken))return NO;
 NSString*op=d[1];
 if(same(op,@"scan")){
   if(d.count<7||d.count>1007||[d[6] integerValue]!=d.count-7)return NO;
   NSMutableArray*raw=[NSMutableArray array],*rows=[NSMutableArray array];
   Ink4 inks[1000];
   for(int i=7;i<d.count;i++){
     NSArray*r=[d[i] componentsSeparatedByString:@","];
     if(r.count!=4||![r[0] length]||!readInk(r[1],&inks[i-7]))return NO;
     [raw addObject:r];
   }
   for(int i=0;i<raw.count;i++){
     NSArray*r=raw[i];Ink4 v=inks[i];int sum=v.c+v.m+v.y+v.k;
     NSString*near=@"";int best=37;
     if([r[0] hasPrefix:@"C"])for(int j=0;j<raw.count;j++){
       if(j==i||![raw[j][0] hasPrefix:@"C"])continue;
       Ink4 u=inks[j];int c=v.c-u.c,m=v.m-u.m,y=v.y-u.y,k=v.k-u.k;
       int dist=c*c+m*m+y*y+k*k;
       if(abs(c)<=3&&abs(m)<=3&&abs(y)<=3&&abs(k)<=3&&dist<best){best=dist;near=raw[j][1];}
     }
     NSString*flag=[r[0] hasPrefix:@"S"]?@"专色":[r[0] hasPrefix:@"R"]?@"RGB":
       v.k>=90&&sum>v.k?@"混色黑":sum>300?@"高墨量":near.length?@"相近":@"CMYK";
     [rows addObject:@[r[0],r[1],r[2],r[3],flag,near,F(@"%d",sum)]];
   }
   auditHash=d[2];auditRows=rows;
   summaryText=F(@"%@ 个对象   ·   跳过 %@ 项   ·   锁定 %@ 处",d[3],d[4],d[5]);
   [filterMenu selectItemAtIndex:0];[self filterAudit:nil];
   [self message:@"已统计纯色 · 色值按文档模式换算"];return YES;
 }
 if(same(op,@"ground")&&(d.count==4||d.count==5)){[self message:F(@"已填充 %@ × %@ mm · 底色%@",d[2],d[3],d.count==5&&![d[4] intValue]?@"未锁定":@"已锁定")];return YES;}
 if(mode==8)[self display:7];
 if(same(op,@"replace")&&d.count==4){
   [self clearAudit:nil];[self message:F(@"已替换 %@ 处，失败 %@ 处。请重新统计。",d[2],d[3])];
 }else if(same(op,@"select")&&d.count==3){
   [self message:F(@"本页选取 %@ 项（含所在组），选区变化后请重查。",d[2])];
 }else if(same(op,@"cards")&&d.count==3){
   [self message:F(@"已在当前页中央插入 %@ 个 CMYK 色样。",d[2])];
 }else if(same(op,@"none"))[self message:@"没有可操作的同色项，请查看范围和锁定状态。"];
 else{[self clearAudit:nil];[self message:same(op,@"empty")?@"请先选中对象。":@"范围或颜色已变化，请重新统计。"];}
 return YES;
}
- (void)pollAudit:(NSInteger)t left:(int)n{
 if((mode!=7&&mode!=8&&mode!=9)||pickTicket!=t)return;
 NSPasteboard*p=[NSPasteboard generalPasteboard];
 if(p.changeCount!=auditChange){
   NSString*s=[p stringForType:@"public.utf8-plain-text"];
   if(s.length&&s.length<150000&&[s hasPrefix:auditToken]&&[self receiveAudit:[NSString stringWithUTF8String:s.UTF8String]])return;
 }
 if(n==168&&readyKey&&!same(choice(),@"手动"))[self message:@"等待 CDR 回执，请确认脚本检查器已选工具箱。"];
 if(n>0)after(.15,^{[self pollAudit:t left:n-1];});
 else [self message:@"未收到回执，请检查 CDR 脚本和画布再操作。"];
}
- (void)requestAudit:(NSString*)op extra:(NSString*)extra{
 if(busy||setupTask){[self message:@"请等待上一项操作完成。"];return;}
 auditToken=F(@"DBSQ%.0f",[NSDate date].timeIntervalSince1970*1000000);
 auditChange=[NSPasteboard generalPasteboard].changeCount;
 [self execute:F(@"CDRBOX1:audit:%ld:%@:%@%@",areaMenu.indexOfSelectedItem,op,[auditToken substringFromIndex:3],extra)];
 if(hostApp&&hostKind==1)[self pollAudit:pickTicket left:200];
}
- (void)scanAudit:(id)s{if(!busy&&!setupTask)[self clearAudit:nil];[self requestAudit:@"scan" extra:@""];}
- (NSString*)auditMatch{return F(@":%@:%@:%ld",auditHash,auditChoice[0],partMenu.indexOfSelectedItem);}
- (void)selectAudit:(id)s{if(auditChoice&&auditHash)[self requestAudit:@"select" extra:[self auditMatch]];}
- (void)seedAudit:(id)s{
 Ink4 v;if(auditChoice&&readInk(auditChoice[1],&v)){[self setMainInk:v];[self display:2];}
}
- (void)replaceAudit:(id)s{
 chooseDestination=NO;
 if(!auditChoice||!auditHash){[self message:@"请先统计画布并选择原色。"];return;}
 if([auditChoice[0] hasPrefix:@"S"]){[self message:@"专色不能直接批量替换。"];return;}
 if(![self mixCount]){[self message:@"没有匹配项，请切换填充或轮廓范围。"];return;}
 [self display:8];
}
- (void)cardsAudit:(id)s{
 NSString*codes=@"";
 for(NSInteger i=batchIndex*6;i<visibleRows.count&&i<batchIndex*6+6;i++){
   Ink4 v;if(!readInk(visibleRows[i][1],&v))return;
   codes=F(@"%@:%@",codes,bookCode(v,0));
 }
 if(codes.length)[self requestAudit:@"cards" extra:codes];
 else [self message:@"请先统计。"];
}
