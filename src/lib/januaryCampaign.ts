// The former lead-capture landing is no longer used. Keep the explicit seasonal UI
// opt-in, but route visitors to the site's direct commercial contact experience.
export function januaryCampaignLink(enabled:string|undefined,_placement:"home"|"menu"){
  return enabled==="true"?"/demo":null;
}
