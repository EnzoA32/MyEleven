self.addEventListener("push",event=>{
  let data={title:"My Eleven",body:"Tu as une nouvelle notification.",url:"/"};
  try{if(event.data)data={...data,...event.data.json()};}catch{}
  event.waitUntil(self.registration.showNotification(data.title||"My Eleven",{
    body:data.body||"",icon:"/icon-192.png",badge:"/icon-192.png",
    data:{url:data.url||"/"},tag:data.tag||undefined
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const url=event.notification.data?.url||"/";
  event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const client of list){if("focus" in client)return client.focus().then(()=>client.navigate(url));}
    return clients.openWindow(url);
  }));
});