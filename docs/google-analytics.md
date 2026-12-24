# Google Analytics: the switches in Google's admin

For the owner, who sets them; no session does. The site counts page views and shopping steps itself (`lib/analytics/`), so Google's automatic extras stay off: they would count page views twice, and could send what the site holds back.

Where: Admin > Data collection and modification > Data streams > the site's web stream > Enhanced measurement ([Google's page](https://support.google.com/analytics/answer/9216061)).

- [ ] Open its settings (the gear) first. Under Page views, the advanced setting "based on browser history events": **off**. Google does not say that the main switch turns this one off too.
- [ ] In the same settings, each **off**: Scrolls, Outbound clicks, Site search, Video engagement, File downloads, Form interactions.
- [ ] Then the Enhanced measurement switch itself: **off**.
