@interface TagScroller:NSScrollView @end
@implementation TagScroller
-(void)scrollWheel:(NSEvent*)e{
 if(fabs(e.scrollingDeltaY)>fabs(e.scrollingDeltaX)){
  CGFloat x=self.contentView.bounds.origin.x-e.scrollingDeltaY*(e.hasPreciseScrollingDeltas?1:18);
  [self.contentView scrollToPoint:NSMakePoint(cap(x,0,MAX(0,self.documentView.frame.size.width-self.bounds.size.width)),0)];
 }else [super scrollWheel:e];
}
@end
@interface TagGrip: NSView
@property(copy)void(^drop)(NSInteger);
@property NSInteger index;
@end
@implementation TagGrip
-(void)resetCursorRects{[self addCursorRect:self.bounds cursor:NSCursor.openHandCursor];}
-(void)drawRect:(NSRect)r{[@"≡" drawAtPoint:NSMakePoint(7,2) withAttributes:@{NSFontAttributeName:[NSFont systemFontOfSize:18],NSForegroundColorAttributeName:uiColor(soft)}];}
-(void)mouseDown:(NSEvent*)e{
 NSView*list=self.superview;[NSCursor.closedHandCursor push];NSPoint start=self.frame.origin;
 while(YES){
  NSEvent*ev=[self.window nextEventMatchingMask:NSEventMaskLeftMouseDragged|NSEventMaskLeftMouseUp];
  if(!ev||ev.type==NSEventTypeLeftMouseUp)break;
  [list autoscroll:ev];CGFloat y=[list convertPoint:ev.locationInWindow fromView:nil].y;
  [self setFrameOrigin:NSMakePoint(start.x,cap(y-14,2,list.bounds.size.height-30))];
 }
 [NSCursor pop];NSInteger target=floor(NSMidY(self.frame)/34);[self setFrameOrigin:start];if(self.drop)self.drop(target);
}
@end
