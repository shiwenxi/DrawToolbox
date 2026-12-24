-(void)expandBoard{
 if(boardZoom.visible||mode!=15)return;
 if(!boardZoom){
  NSRect f=(panel.screen?:NSScreen.mainScreen).visibleFrame;
  boardZoom=[[Bar alloc]initWithContentRect:RECT(0,0,MIN(1120,f.size.width*.88),MIN(780,f.size.height*.84)) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
  boardZoom.title=@"拼板预览";boardZoom.delegate=self;boardZoom.releasedWhenClosed=NO;
  boardZoom.hidesOnDeactivate=NO;boardZoom.contentMinSize=NSMakeSize(600,410);
  boardZoom.collectionBehavior=panel.collectionBehavior;
  NSRect z=boardZoom.frame;[boardZoom setFrameOrigin:NSMakePoint(NSMidX(f)-z.size.width/2,NSMidY(f)-z.size.height/2)];
 }
 boardZoom.level=panel.level;
 [board removeFromSuperview];board.frame=boardZoom.contentView.bounds;
 board.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;
 [boardZoom.contentView addSubview:board];
 [board evaluateJavaScript:@"magnify(true)" completionHandler:nil];
 [panel orderOut:nil];[boardZoom makeKeyAndOrderFront:nil];[boardZoom makeFirstResponder:board];
}
-(void)windowWillClose:(NSNotification*)note{
 if(note.object!=boardZoom)return;
 [board removeFromSuperview];board.autoresizingMask=NSViewNotSizable;board.frame=RECT(0,H,rootView.bounds.size.width,rootView.bounds.size.height-106);[rootView addSubview:board];
 [board evaluateJavaScript:@"magnify(false)" completionHandler:nil];
 [panel orderFrontRegardless];
}
-(void)orderRail:(NSInteger)from to:(NSInteger)to{
 NSMutableArray *order=[[PREF arrayForKey:@"boardRail"] mutableCopy];
 if(order.count==5)[order addObject:@5];
 if(order.count==6){NSUInteger i=[order indexOfObject:@5];if(i!=NSNotFound)[order insertObjects:@[@6,@7,@8] atIndexes:[NSIndexSet indexSetWithIndexesInRange:NSMakeRange(i,3)]];}
 NSArray *defaults=@[@0,@1,@4,@2,@3,@6,@7,@8,@5];
 if(from==-2||order.count!=9||![[NSSet setWithArray:order] isEqualToSet:[NSSet setWithArray:defaults]])order=defaults.mutableCopy;
 if(from>=0){[order removeObject:@(from)];[order insertObject:@(from) atIndex:MIN(8,MAX(0,to))];}
 [PREF setObject:order forKey:@"boardRail"];
 for(int i=0;i<9;i++){int j=[order[i] intValue];
 if(from>=0){[NSAnimationContext runAnimationGroup:^(NSAnimationContext*c){c.duration=.13;[[self->nav[j] animator] setFrameOrigin:NSMakePoint(4,7+57*i)];} completionHandler:nil];}else [nav[j] setFrameOrigin:NSMakePoint(4,7+57*i)];quickKeys[j].frame=RECT(19+42*i,3,41,24);}
}
-(void)syncBoardSkin{
 if(!board)return;
 NSData*json=[NSJSONSerialization dataWithJSONObject:themeSlots[skinID] options:0 error:NULL];
 [board evaluateJavaScript:F(@"applyTheme(%@)",[[NSString alloc]initWithData:json encoding:4]) completionHandler:nil];
}
-(void)boardSetup{
 [self syncBoardSkin];
 NSData*d=[NSJSONSerialization dataWithJSONObject:[PREF arrayForKey:@"boardSizes"]?:@[] options:0 error:NULL];
 [board evaluateJavaScript:F(@"setup('%d',%@)",hostApp.processIdentifier,[[NSString alloc]initWithData:d encoding:4]) completionHandler:nil];
}
-(void)boardPage:(id)sender{[self display:15];}
-(void)openBoard{
 if(!board){
 WKWebViewConfiguration*c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
 [c.userContentController addScriptMessageHandler:self name:@"board"];
 board=[[PanelWebView alloc]initWithFrame:RECT(0,H,W,620) configuration:c];
 [rootView addSubview:board];
 NSString*html=[NSString stringWithContentsOfFile:[NSBundle.mainBundle pathForResource:@"Board" ofType:@"html"] encoding:4 error:NULL];
 [board loadHTMLString:html baseURL:nil];
 }else [self boardSetup];
}
-(void)userContentController:(WKUserContentController*)v didReceiveScriptMessage:(WKScriptMessage*)m{
 if(m.webView==studio&&m.frameInfo.mainFrame){[self studioMessage:m.body];return;}
 if(m.webView!=board||!m.frameInfo.mainFrame)return;
 id value=m.body;
 if([value isKindOfClass:NSArray.class]){BOOL deleted=[value count]<[PREF arrayForKey:@"boardSizes"].count;[PREF setObject:value forKey:@"boardSizes"];[self message:deleted?@"已删除所选规格":@"已保存铁皮规格"];return;}
 if(![value isKindOfClass:NSString.class])return;
 if(same(value,@"ready")){
  NSString*cut=[PREF stringForKey:@"boardCut449"];
  if(![@[@"auto",@"roll",@"two",@"multi"] containsObject:cut])cut=[PREF boolForKey:@"boardMultiPass"]?@"multi":@"auto";
  [board evaluateJavaScript:F(@"setCut('%@')",cut) completionHandler:nil];[self boardSetup];return;
 }
 if([@[@"cut:auto",@"cut:roll",@"cut:two",@"cut:multi"] containsObject:value]){[PREF setObject:[value substringFromIndex:4] forKey:@"boardCut449"];return;}
 if(same(value,@"expand")){[self expandBoard];return;}if(same(value,@"shrink")){[boardZoom close];return;}
 if(mode!=15)return;if(busy){[self message:@"请等待当前操作完成"];return;}
 int pid=hostApp.processIdentifier;[self route:nil];
 if(pid!=hostApp.processIdentifier){[self message:@"软件已切换，请重新取件"];return;}
 if(same(value,@"sheet")||same(value,@"read")||same(value,@"extra"))[self execute:F(@"CDRBOX1:board:%@",value)];
 else if([value hasPrefix:@"CDRBOX1:board:make:"])[self execute:value];
}
-(void)boardReply:(NSString*)s{
 s=[s stringByTrimmingCharactersInSet:[NSCharacterSet characterSetWithRange:NSMakeRange(0,33)]];
 NSData*d=[NSJSONSerialization dataWithJSONObject:@[s] options:0 error:NULL];
 [board evaluateJavaScript:F(@"receive((%@)[0])",[[NSString alloc]initWithData:d encoding:4]) completionHandler:nil];
 [self message:@"按外接矩形计算 · 边距与咬口叠加"];
}
-(void)waitBoard:(NSInteger)change ticket:(NSInteger)t tries:(int)n{
 if(t!=pickTicket||mode!=15)return;
 NSPasteboard*p=NSPasteboard.generalPasteboard;
 if(p.changeCount!=change){NSString*s=[p stringForType:NSPasteboardTypeString];if([s hasPrefix:@"DBBOARD:"]){[self boardReply:s];return;}}
 if(n<=0){[self message:@"未读到零件，请单选图形或群组重试。"];return;}
 after(.12,^{[self waitBoard:change ticket:t tries:n-1];});
}
