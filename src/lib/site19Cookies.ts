import {CONSENT_KEY} from "./analytics.ts";
export const COOKIE_NOTICE_KEY="drtasks-cookie-notice-v1";
export const COOKIE_NOTICE_EVENT="drtasks:cookie-notice";
// Dismissal of the notice (kept for compatibility). The measurement choice below is what decides the banner.
export function noticeAcknowledged(storage:Pick<Storage,"getItem">|null):boolean{
  try{return storage?.getItem(COOKIE_NOTICE_KEY)==="acknowledged";}catch{return false;}
}
export function acknowledgeNotice(storage:Pick<Storage,"setItem">|null):boolean{
  try{if(!storage)return false;storage.setItem(COOKIE_NOTICE_KEY,"acknowledged");return true;}catch{return false;}
}
export function resetNotice(storage:Pick<Storage,"removeItem">|null):boolean{
  try{if(!storage)return false;storage.removeItem(COOKIE_NOTICE_KEY);return true;}catch{return false;}
}

// Measurement consent (Google Analytics through Google Consent Mode). Same key the <head> bootstrap reads.
export type MeasurementChoice="granted"|"denied";
export function measurementChoice(storage:Pick<Storage,"getItem">|null):MeasurementChoice|null{
  try{const v=storage?.getItem(CONSENT_KEY);return v==="granted"||v==="denied"?v:null;}catch{return null;}
}
export function saveMeasurementChoice(storage:Pick<Storage,"setItem">|null,choice:MeasurementChoice):boolean{
  try{if(!storage)return false;storage.setItem(CONSENT_KEY,choice);storage.setItem(COOKIE_NOTICE_KEY,"acknowledged");return true;}catch{return false;}
}
export function clearMeasurementChoice(storage:Pick<Storage,"removeItem">|null):boolean{
  try{if(!storage)return false;storage.removeItem(CONSENT_KEY);storage.removeItem(COOKIE_NOTICE_KEY);return true;}catch{return false;}
}
