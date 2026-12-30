export const COOKIE_NOTICE_KEY="drtasks-cookie-notice-v1";
export const COOKIE_NOTICE_EVENT="drtasks:cookie-notice";
// The current site has no optional measurement/advertising tag. Remember only dismissal.
export function noticeAcknowledged(storage:Pick<Storage,"getItem">|null):boolean{
  try{return storage?.getItem(COOKIE_NOTICE_KEY)==="acknowledged";}catch{return false;}
}
export function acknowledgeNotice(storage:Pick<Storage,"setItem">|null):boolean{
  try{if(!storage)return false;storage.setItem(COOKIE_NOTICE_KEY,"acknowledged");return true;}catch{return false;}
}
export function resetNotice(storage:Pick<Storage,"removeItem">|null):boolean{
  try{if(!storage)return false;storage.removeItem(COOKIE_NOTICE_KEY);return true;}catch{return false;}
}
