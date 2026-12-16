@interface AppDragIcon:NSView<NSDraggingSource>
@property(strong) NSImage *icon;
@end
@implementation AppDragIcon
- (BOOL)acceptsFirstMouse:(NSEvent*)event{return YES;}
- (void)drawRect:(NSRect)dirty{[self.icon drawInRect:self.bounds];}
- (void)mouseDown:(NSEvent*)event{} // Keep the drag on the icon instead of moving the panel.
- (NSDraggingItem*)appItem{
 NSDraggingItem*item=[[NSDraggingItem alloc]initWithPasteboardWriter:[[NSBundle mainBundle]bundleURL]];
 [item setDraggingFrame:self.bounds contents:self.icon];
 return item;
}
- (void)mouseDragged:(NSEvent*)event{
 [self beginDraggingSessionWithItems:@[[self appItem]] event:event source:self];
}
- (NSDragOperation)draggingSession:(NSDraggingSession*)session sourceOperationMaskForDraggingContext:(NSDraggingContext)context{
 return NSDragOperationCopy|NSDragOperationLink|NSDragOperationGeneric;
}
@end
