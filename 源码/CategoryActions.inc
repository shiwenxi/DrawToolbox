-(NSString*)tagOrderKey{return fontScope==3?@"maokenOrder458":@"fontOrder421";}
-(NSString*)tagPinKey{return fontScope==3?@"maokenPinned458":@"fontPinned421";}
-(void)loadCategorySet{
 NSArray*names=@[@"黑体",@"宋体",@"手写体",@"毛笔体",@"圆体",@"楷体",@"行书",@"草书",@"艺术体",@"标题体",@"卡通体",@"复古体",@"花体",@"科技体",@"等宽",@"窄体",@"特粗体",@"斜体",@"符号",@"其他"];
 if(fontScope==3)names=@[@"黑体",@"宋体",@"手写体",@"书法体",@"圆体",@"楷体",@"创意体",@"像素体",@"仿宋",@"隶书",@"行书",@"草书",@"其他"];
 tagNames=[NSMutableArray array];for(NSString*n in [PREF arrayForKey:[self tagOrderKey]])if([names containsObject:n]&&![tagNames containsObject:n])[tagNames addObject:n];
 for(NSString*n in names)if(![tagNames containsObject:n])[tagNames addObject:n];
 pinned=[NSMutableSet setWithArray:[PREF arrayForKey:[self tagPinKey]]?:[names subarrayWithRange:NSMakeRange(0,4)]];
 activeTag=@"全部";
 [tagPanel orderOut:nil];
}
-(void)buildCategories{
 [self loadCategorySet];
 tagBar=[[Surface alloc]initWithFrame:RECT(16,265,320,29)];[page addSubview:tagBar];
 tagScroll=[[TagScroller alloc]initWithFrame:RECT(0,0,266,29)];tagScroll.drawsBackground=NO;tagScroll.hasHorizontalScroller=YES;tagScroll.scrollerStyle=NSScrollerStyleOverlay;tagScroll.autohidesScrollers=YES;
 tagScroll.documentView=[[Surface alloc]initWithFrame:RECT(0,0,266,29)];[tagBar addSubview:tagScroll];
 moreTag=key(tagBar,RECT(269,0,51,27),@"更多",nil,self,@selector(moreCategories:),cell,white);
 moreTag.toolTip=@"查看其他分类，管理常用分类与顺序";[self drawTags];
}
-(void)drawTags{
 NSView*v=tagScroll.documentView;for(NSView*child in v.subviews.copy)[child removeFromSuperview];
 // Reserve a place for the current filter before adding more buttons.
 // A wider window draws the next tags in the user's saved order.
 CGFloat available=floor(tagScroll.contentSize.width);
 if(available<60)return;
 NSMutableArray*order=[NSMutableArray arrayWithObject:@"全部"];
 for(NSString*n in tagNames)if([pinned containsObject:n])[order addObject:n];
 for(NSString*n in tagNames)if(![pinned containsObject:n])[order addObject:n];
 CGFloat (^cost)(NSString*)=^CGFloat(NSString*n){return 13*n.length+14;};
 NSMutableArray*visible=[NSMutableArray array];
 CGFloat remain=available+4;
 if(![activeTag isEqual:@"全部"])remain-=cost(activeTag);
 for(NSString*n in order){
  if([n isEqual:activeTag]&&![n isEqual:@"全部"]){[visible addObject:n];continue;}
  if(cost(n)>remain)break;
  [visible addObject:n];remain-=cost(n);
 }
 if(![visible containsObject:activeTag])[visible addObject:activeTag];
 CGFloat x=0,slack=remain/MAX(1,visible.count);
 for(NSString*n in visible){
  BOOL on=[n isEqual:activeTag];
  CGFloat width=cost(n)-4+slack;
  NSRect r=RECT(round(x),0,round(x+width)-round(x),27);
  NSButton*b=key(v,r,n,nil,self,@selector(selectCategory:),on?mint:cell,on?@"FFFFFF":white);b.toolTip=n;
  x+=width+4;
 }
 [v setFrameSize:NSMakeSize(available,29)];
 [tagScroll.contentView scrollToPoint:NSZeroPoint];
 paint(moreTag,visible.count==order.count?@"管理":@"更多",cell,white,13);
}
-(void)selectCategory:(id)sender{
 activeTag=[sender isKindOfClass:NSMenuItem.class]?[sender representedObject]:[sender toolTip];
 [self drawTags];[self filter];
}
-(void)moreCategories:(id)sender{
 if(tagScroll.documentView.subviews.count==tagNames.count+1){[self editTags:sender];return;}
 NSMenu*m=[NSMenu new];NSMenuItem*edit=[m addItemWithTitle:@"管理分类与顺序…" action:@selector(editTags:) keyEquivalent:@""];edit.target=self;
 [m addItem:NSMenuItem.separatorItem];
 NSMutableSet*visible=[NSMutableSet set];
 for(NSView*v in tagScroll.documentView.subviews)if(v.toolTip)[visible addObject:v.toolTip];
 for(NSString*n in tagNames)if(![visible containsObject:n]){
  NSMenuItem*it=[m addItemWithTitle:n action:@selector(selectCategory:) keyEquivalent:@""];it.target=self;it.representedObject=n;if([n isEqual:activeTag])it.state=1;
 }
 [m popUpMenuPositioningItem:nil atLocation:NSMakePoint(0,moreTag.bounds.size.height) inView:moreTag];
}
-(void)editTags:(id)sender{
 if(!tagPanel){
  tagPanel=[[NSPanel alloc]initWithContentRect:RECT(0,0,312,432) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable backing:NSBackingStoreBuffered defer:NO];
  tagPanel.releasedWhenClosed=NO;tagPanel.title=@"管理免费字体分类";tagPanel.level=NSFloatingWindowLevel;
  Surface*body=[[Surface alloc]initWithFrame:RECT(0,0,312,432)];tagPanel.contentView=body;
  label(body,@"勾选优先显示，拖动 ≡ 排序。拉宽可显示更多。",RECT(12,9,292,24),11,soft,.1);
  NSScrollView*sv=[[NSScrollView alloc]initWithFrame:RECT(10,40,292,340)];sv.hasVerticalScroller=YES;sv.drawsBackground=NO;[body addSubview:sv];
  tagList=[[Surface alloc]initWithFrame:RECT(0,0,272,34*tagNames.count)];sv.documentView=tagList;
  key(body,RECT(12,390,288,31),@"完成",nil,tagPanel,@selector(close),mint,@"FFFFFF");
  [tagPanel center];
 }
 tagPanel.title=fontScope==3?@"管理猫啃网分类":@"管理免费字体分类";
 [tagList setFrameSize:NSMakeSize(272,34*tagNames.count)];
 tone(tagPanel.contentView,bg,10);[self renderTags];[tagPanel makeKeyAndOrderFront:nil];
}
-(void)renderTags{
 for(NSView*v in tagList.subviews.copy)[v removeFromSuperview];
 for(NSInteger i=0;i<tagNames.count;i++){
  NSString*n=tagNames[i];CGFloat y=34*i;
  NSButton*b=[NSButton checkboxWithTitle:n target:self action:@selector(toggleTag:)];b.tag=i;b.state=[pinned containsObject:n];b.frame=RECT(8,y+3,136,28);
  b.attributedTitle=[[NSAttributedString alloc]initWithString:n attributes:@{NSForegroundColorAttributeName:uiColor(white)}];[tagList addSubview:b];
  for(int j=0;j<2;j++){NSButton*move=key(tagList,RECT(164+36*j,y+3,32,27),j?@"↓":@"↑",nil,self,@selector(moveTag:),cell,white);move.tag=2*i+j;move.enabled=j?i+1<tagNames.count:i>0;}
  TagGrip*g=[[TagGrip alloc]initWithFrame:RECT(238,y+2,32,30)];__weak TypeFinder*w=self;g.drop=^(NSInteger end){[w moveIndex:i to:end];};[tagList addSubview:g];
 }
}
-(void)toggleTag:(NSButton*)b{
 NSString*n=tagNames[b.tag];if(b.state)[pinned addObject:n];else{[pinned removeObject:n];if([activeTag isEqual:n])activeTag=@"全部";}
 [PREF setObject:pinned.allObjects forKey:[self tagPinKey]];[self drawTags];[self filter];
}
-(void)moveTag:(NSButton*)b{[self moveIndex:b.tag/2 to:b.tag/2+(b.tag%2?1:-1)];}
-(void)moveIndex:(NSInteger)i to:(NSInteger)j{
 if(i==j||j<0||j>=tagNames.count)return;
 NSString*n=tagNames[i];[tagNames removeObjectAtIndex:i];[tagNames insertObject:n atIndex:j];[PREF setObject:tagNames forKey:[self tagOrderKey]];[self renderTags];[self drawTags];
}
