function getRealTikTokLinks() {
    let allLinks = [...document.querySelectorAll("a[href*='/video/']")]
      .map(a => a.href)
      .filter((v, i, self) => self.indexOf(v) === i);
  
    let realLinks = allLinks.filter(url => {
      let user = url.split("/")[3]; // after '@'
      return isNaN(user.replace("@","")); // keep only non-numeric
    });
  
    return realLinks;
  }
  
  // Make links available when popup asks
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "getLinks") {
      sendResponse({ links: getRealTikTokLinks() });
    }
  });
  