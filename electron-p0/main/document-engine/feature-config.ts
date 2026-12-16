/** C1 is an isolated QA candidate. Packaged/public product activation remains HOLD. */
export function documentEngineC1Enabled(input:Readonly<{packaged:boolean;qaProfile:boolean;optIn:unknown}>){return !input.packaged&&input.qaProfile&&input.optIn==='c1-local-qa';}
