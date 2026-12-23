// Test only: puts the simulator's Safari in the state of a phone that does not colour the strip above the page (docs/agents/iphone-safari.md).
#import <UIKit/UIKit.h>
#import <objc/runtime.h>
#import <objc/message.h>
static void (*orig)(id, SEL, BOOL);
static void forced(id s, SEL c, BOOL v) { orig(s, c, YES); }
static void (*pocket)(id, SEL, id, NSUInteger);
static void forcedPocket(id s, SEL c, id col, NSUInteger e) { pocket(s, c, e == 1 ? [UIColor.systemBackgroundColor resolvedColorWithTraitCollection:[(UIView *)s traitCollection]] : col, e); }
__attribute__((constructor)) static void start(void) { dispatch_async(dispatch_get_main_queue(), ^{
  Class c = NSClassFromString(@"WKWebView"); Method m = class_getInstanceMethod(c, NSSelectorFromString(@"_setShouldSuppressTopColorExtensionView:"));
  Method p = class_getInstanceMethod(UIScrollView.class, NSSelectorFromString(@"_setPocketColor:forEdge:"));
  NSLog(@"[gap] web switch %d pocket %d", m != NULL, p != NULL);
  if (m) orig = (void *)method_setImplementation(m, (IMP)forced);
  if (p) pocket = (void *)method_setImplementation(p, (IMP)forcedPocket); }); }
