"use client";

import { useEffect, useId, useRef } from "react";
import { Box } from "@mui/material";
import { characterPartCatalog, type CharacterParts } from "@/jianghu/character-assets";

type Props = { parts: CharacterParts; size?: number; label?: string; onCanvasReady?: (canvas: HTMLCanvasElement | null) => void };

function ManhwaCharacter({ parts, title }: { parts: CharacterParts; title: string }) {
  const uid = useId().replace(/:/g, "");
  const asset = (id: string) => characterPartCatalog[id];
  const face = asset(parts.face), eyes = asset(parts.eyes), hair = asset(parts.hair);
  const outfit = asset(parts.outfit), outerwear = asset(parts.outerwear), belt = asset(parts.belt);
  const headwear = asset(parts.headwear), accessory = asset(parts.accessory), weapon = asset(parts.weapon);
  const backdrop = asset(parts.backdrop);
  const broad = parts.build === "build-broad", slim = parts.build === "build-slim";
  const refined = parts.face === "face-refined", weathered = parts.face === "face-weathered";
  const longHair = parts.hair === "hair-long", braid = parts.hair === "hair-braid";
  const topknot = parts.hair === "hair-topknot", tired = parts.eyes === "eyes-tired";
  const sharp = parts.eyes === "eyes-sharp", smirk = parts.expression === "expression-smirk";
  const determined = parts.expression === "expression-determined";
  const id = (name: string) => uid + "-" + name;
  const url = (name: string) => "url(#" + id(name) + ")";

  return (
    <svg viewBox="0 0 640 800" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id={id("sky")} x2="0" y2="1"><stop stopColor={backdrop.color}/><stop offset="1" stopColor="#11191b"/></linearGradient>
        <linearGradient id={id("skin")} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4d6ba"/><stop offset=".42" stopColor={face.color}/><stop offset="1" stopColor={face.accent}/></linearGradient>
        <linearGradient id={id("robe")} x1="0" y1="0" x2=".8" y2="1"><stop stopColor={outfit.accent}/><stop offset=".2" stopColor={outfit.color}/><stop offset=".75" stopColor={outfit.color}/><stop offset="1" stopColor="#171c20"/></linearGradient>
        <linearGradient id={id("cloak")} x1="0" y1="0" x2="1" y2="1"><stop stopColor={outerwear.accent}/><stop offset=".3" stopColor={outerwear.color}/><stop offset="1" stopColor="#14191d"/></linearGradient>
        <linearGradient id={id("hair")} x1="0" y1="0" x2=".85" y2="1"><stop stopColor={hair.accent}/><stop offset=".25" stopColor={hair.color}/><stop offset=".78" stopColor="#101014"/><stop offset="1" stopColor={hair.color}/></linearGradient>
        <linearGradient id={id("steel")} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#66747c"/><stop offset=".24" stopColor="#f4f0df"/><stop offset=".52" stopColor={weapon.color}/><stop offset=".78" stopColor="#eef0e8"/><stop offset="1" stopColor="#64727a"/></linearGradient>
        <radialGradient id={id("vignette")}><stop offset=".42" stopColor="#050709" stopOpacity="0"/><stop offset="1" stopColor="#050709" stopOpacity=".72"/></radialGradient>
        <pattern id={id("grain")} width="37" height="41" patternUnits="userSpaceOnUse"><path d="M3 8l5-1M19 25l7-2M31 5l2 1M9 36l4-1" stroke="#f4eadb" strokeOpacity=".12"/><circle cx="27" cy="16" r=".8" fill="#f4eadb" opacity=".16"/></pattern>
        <pattern id={id("brocade")} width="28" height="28" patternUnits="userSpaceOnUse"><path d="M14 2l3 8-3 4-3-4zM14 14l3 8-3 4-3-4z" fill="none" stroke={outfit.accent} strokeOpacity=".32" strokeWidth="1.2"/></pattern>
        <filter id={id("blur")}><feGaussianBlur stdDeviation="12"/></filter>
        <clipPath id={id("face-clip")}><path d="M224 166Q218 116 258 91Q320 48 382 91Q422 116 416 166L405 250Q394 306 320 335Q246 306 235 250Z"/></clipPath>
      </defs>

      {/* Atmospheric shan-shui ink landscape */}
      <rect width="640" height="800" fill={url("sky")}/>
      <path d="M0 280L74 175 115 218 203 84 278 204 350 111 432 223 518 127 640 274V800H0Z" fill="#182729" opacity=".78"/>
      <path d="M0 355L92 264 153 302 251 175 320 292 409 196 497 313 570 230 640 300V800H0Z" fill="#253536" opacity=".86"/>
      <path d="M0 444Q124 348 222 414T438 394T640 421V800H0Z" fill="#111e20" opacity=".92"/>
      <g fill="none" stroke={backdrop.accent} strokeWidth="3" opacity=".23"><path d="M-20 354Q115 306 247 350T665 329M-10 386Q122 341 265 379T665 361M-20 420Q145 373 278 414T660 397"/><path d="M65 185l45-62 28 43 40-59M404 207l37-59 24 44 37-65M500 276l35-51 22 31"/></g>
      <g fill="none" stroke="#e8e0d0" strokeWidth="15" strokeLinecap="round" opacity=".12" filter={url("blur")}><path d="M-30 400Q140 350 268 403T670 385M-20 469Q140 424 306 465T660 451"/></g>
      {parts.backdrop === "backdrop-bamboo" && <g fill="none" stroke="#9aab8d" strokeWidth="8" opacity=".28"><path d="M48 0Q72 170 35 410M92 0Q105 160 80 385M552 0Q520 180 558 430M590 0Q570 160 605 390"/><path d="M37 110q-52-50-68-12m81 72q48-54 75-42m-48 118q-45-42-73-31m493-80q-40-54-77-45m96 142q42-46 76-32"/></g>}
      <ellipse cx="320" cy="720" rx="205" ry="42" fill="#05090b" opacity=".62" filter={url("blur")}/>

      {/* Rear hair */}
      {(longHair || braid) && <g fill={url("hair")} stroke="#17171b" strokeWidth="8" strokeLinejoin="round"><path d="M242 148Q185 210 201 354Q207 443 164 526Q234 512 262 425L280 220Z"/><path d="M398 143Q455 208 438 351Q429 442 479 525Q410 512 380 425L360 214Z"/><path d="M211 245Q198 365 215 448M421 226Q448 345 422 447" fill="none" stroke={hair.accent} strokeWidth="3"/></g>}
      {braid && <g fill="none" strokeLinecap="round"><path d="M430 206Q494 267 450 340Q420 391 462 454Q486 500 458 550" stroke="#17171b" strokeWidth="25"/><path d="M430 206Q494 267 450 340Q420 391 462 454Q486 500 458 550" stroke={hair.color} strokeWidth="15"/><path d="M426 235l34 8m-25 32 30 8m-36 29 29 10m-26 26 28 9m-25 29 29 9m-23 31 29 8m-18 34 27 6" stroke={hair.accent} strokeWidth="4"/><path d="M441 541l34 12-20 25-31-13z" fill={belt.accent} stroke="#17171b" strokeWidth="5"/></g>}

      {/* Full-body trousers and boots */}
      <g stroke="#17171b" strokeWidth="9" strokeLinejoin="round">
        <path d="M256 493Q238 595 249 697L226 755Q264 776 305 756L321 647L337 756Q383 778 418 753L389 691Q402 574 382 493Z" fill="#171b20"/>
        <path d="M228 733Q264 748 303 735L307 775Q270 793 211 777Z" fill="#28252a"/><path d="M340 735Q380 748 414 730L438 778Q387 794 337 777Z" fill="#28252a"/>
        <path d="M213 773Q259 787 309 770L304 792H199Z" fill="#101316"/><path d="M339 770Q388 787 442 769L453 792H342Z" fill="#101316"/>
        <path d="M209 778l92 4m49-4 91 4" fill="none" stroke="#a78b66" strokeWidth="4"/>
      </g>

      {/* Robe silhouette and long split panels */}
      <path d={"M"+(320-(broad?174:slim?132:153))+" 345Q230 318 246 360L174 491Q191 541 236 548L219 767Q267 795 320 767Q373 795 421 767L404 548Q449 541 466 491L394 360Q410 318 "+(320+(broad?174:slim?132:153))+" 345L370 324H270Z"} fill={url("robe")} stroke="#17171b" strokeWidth="10" strokeLinejoin="round"/>
      <path d="M238 386Q211 487 242 539L220 750Q259 768 294 757L309 535 282 390Z" fill={outfit.color} opacity=".85"/>
      <path d="M402 386Q429 487 398 539L420 750Q381 768 346 757L331 535 358 390Z" fill="#11191e" opacity=".62"/>
      <path d="M238 386Q211 487 242 539L220 750Q259 768 294 757L309 535 282 390Z" fill={url("brocade")} opacity=".68"/>
      <path d="M402 386Q429 487 398 539L420 750Q381 768 346 757L331 535 358 390Z" fill={url("brocade")} opacity=".4"/>
      <g fill="none" stroke={outfit.accent} strokeWidth="4" opacity=".72" strokeLinecap="round"><path d="M271 414Q254 513 270 612T256 744M294 434Q283 528 300 625T291 758M369 414Q386 513 370 612T384 744M346 434Q357 528 340 625T349 758"/><path d="M320 473Q304 575 320 681Q336 575 320 473M248 550Q320 570 392 550"/></g>

      {/* Sleeves and hands */}
      <path d="M254 354Q204 342 181 388L112 504Q106 534 139 551L210 518Q250 461 282 415Z" fill={outfit.color} stroke="#17171b" strokeWidth="10"/>
      <path d="M386 354Q436 342 459 388L528 504Q534 534 501 551L430 518Q390 461 358 415Z" fill={outfit.color} stroke="#17171b" strokeWidth="10"/>
      <path d="M117 500Q159 507 204 479L219 520Q177 559 136 560Q112 540 117 500Z" fill={outfit.accent} stroke="#17171b" strokeWidth="7"/>
      <path d="M523 500Q481 507 436 479L421 520Q463 559 504 560Q528 540 523 500Z" fill={outfit.accent} stroke="#17171b" strokeWidth="7"/>
      <g fill="none" stroke="#f0dfc6" strokeWidth="3" opacity=".36"><path d="M141 502Q174 450 215 402M159 522Q185 482 218 453M499 502Q466 450 425 402M481 522Q455 482 422 453"/></g>
      {parts.outerwear !== "outerwear-none" && <g><path d="M267 337Q214 318 191 377L151 486Q169 519 215 529L256 431 281 374Z" fill={url("cloak")} stroke="#17171b" strokeWidth="11" strokeLinejoin="round"/><path d="M373 337Q426 318 449 377L489 486Q471 519 425 529L384 431 359 374Z" fill={url("cloak")} stroke="#17171b" strokeWidth="11" strokeLinejoin="round"/><path d="M193 385Q180 447 163 486M447 385Q460 447 477 486M206 405Q227 389 245 390M434 405Q413 389 395 390" fill="none" stroke={outerwear.accent} strokeWidth="5"/></g>}

      {/* Waist sash and layered knot */}
      <path d="M222 518Q320 542 418 518L413 558Q320 585 227 558Z" fill={belt.color} stroke="#17171b" strokeWidth="8"/>
      <path d="M285 535Q320 550 355 535L346 562Q320 579 294 562Z" fill={belt.accent} stroke="#17171b" strokeWidth="5"/>
      <path d="M320 557L365 570 347 638 316 604 287 645 278 576Z" fill={belt.color} stroke="#17171b" strokeWidth="7"/>
      <path d="M320 566L342 579 333 610 320 595 306 611 298 580Z" fill={belt.accent} stroke="#17171b" strokeWidth="4"/>
      <path d="M237 541Q320 565 403 541" fill="none" stroke="#f4d9a3" strokeWidth="3" strokeDasharray="5 8" opacity=".72"/>

      {/* Neck and face */}
      <path d="M282 278L279 359Q320 392 361 359L358 278Z" fill={url("skin")} stroke="#17171b" strokeWidth="8"/>
      <path d="M282 316Q320 354 358 316L359 359Q320 392 279 359Z" fill={face.accent} opacity=".42"/>
      <path d="M224 166Q218 116 258 91Q320 48 382 91Q422 116 416 166L405 250Q394 306 320 335Q246 306 235 250Z" fill={url("skin")} stroke="#17171b" strokeWidth="9" strokeLinejoin="round"/>
      <g clipPath={url("face-clip")}><path d="M322 88Q386 111 391 197Q390 273 335 325Q405 296 424 215L425 80Z" fill="#8e5d4e" opacity=".17"/><path d="M224 224Q251 256 282 252Q257 283 231 265Z" fill="#f6d8c0" opacity=".45"/><path d="M320 91Q286 157 298 224Q303 269 320 292Q335 255 339 218Q348 150 320 91Z" fill="#fff0dc" opacity=".12"/><path d="M232 255Q264 280 291 270M408 255Q376 280 349 270" fill="none" stroke="#8c5548" strokeWidth="4" opacity=".22"/>{weathered && <g fill="none" stroke="#8e5f50" strokeWidth="2.5" opacity=".55"><path d="M240 224l20 5m-15 8 15 3m120-11 20-5m-18 13 15-3M274 290q15 8 28 2m36-1q14 5 28-3"/></g>}</g>

      {/* Tapered eyes, layered lids, iris highlights */}
      <g>
        <path d={sharp ? "M244 194Q273 163 302 190Q278 211 244 194Z" : "M244 194Q272 174 302 190Q278 207 244 194Z"} fill="#fff4e8" stroke="#17171b" strokeWidth="5" strokeLinejoin="round" />
        <path d={sharp ? "M338 190Q367 163 396 194Q362 211 338 190Z" : "M338 190Q368 174 396 190Q362 207 338 190Z"} fill="#fff4e8" stroke="#17171b" strokeWidth="5" strokeLinejoin="round" />
        <ellipse cx="277" cy="191" rx="8" ry={tired ? 7 : 12} fill={eyes.color} />
        <ellipse cx="363" cy="191" rx="8" ry={tired ? 7 : 12} fill={eyes.color} />
        <ellipse cx="279" cy="188" rx="3.2" ry="5" fill="#08090d" />
        <ellipse cx="365" cy="188" rx="3.2" ry="5" fill="#08090d" />
        <circle cx="281" cy="185" r="2.7" fill="#fff" />
        <circle cx="367" cy="185" r="2.7" fill="#fff" />
        <path d="M237 188Q269 160 307 182M333 182Q371 160 403 188" fill="none" stroke="#17171b" strokeWidth="11" strokeLinecap="round" />
        <path d="M246 204Q275 218 301 202M339 202Q365 218 394 204" fill="none" stroke="#9a6659" strokeWidth="2.5" opacity=".8" />
        {tired ? <path d="M246 215Q274 226 300 215M340 215Q366 226 394 215" fill="none" stroke="#946c65" strokeWidth="3" opacity=".65" /> : null}
      </g>
      <path d="M320 198Q310 231 303 247Q315 256 327 248" fill="none" stroke="#9a6655" strokeWidth="4" strokeLinecap="round"/>
      <path d="M310 250Q320 255 330 250" fill="none" stroke="#f8dfc7" strokeWidth="3"/>
      <path d={smirk?"M293 280Q323 293 347 274Q332 302 305 289Z":determined?"M298 282Q320 286 342 282":"M302 281Q320 289 338 281"} fill={smirk?"#8d4e4b":"none"} stroke="#754a45" strokeWidth="4" strokeLinecap="round"/>
      <path d="M296 289Q320 299 344 288" fill="none" stroke="#f2c7b4" strokeWidth="2" opacity=".8"/>
      {refined && <path d="M248 258Q320 278 392 258" fill="none" stroke="#f4d3bd" strokeWidth="2" opacity=".28"/>}

      {/* Individually shaped fringe locks and topknot */}
      <path d="M224 174Q208 108 251 75Q283 43 333 55Q393 46 419 112Q432 142 414 186Q397 157 377 147Q358 174 339 153Q320 177 300 151Q277 181 260 151Q241 157 224 174Z" fill={url("hair")} stroke="#17171b" strokeWidth="10" strokeLinejoin="round"/>
      <path d="M226 156Q250 103 287 79Q270 117 277 157Q252 145 241 179Z" fill={hair.color} stroke="#17171b" strokeWidth="5"/>
      <path d="M282 70Q310 91 305 150Q291 140 278 157Q269 112 282 70Z" fill={hair.color} stroke="#17171b" strokeWidth="5"/>
      <path d="M333 58Q357 94 345 151Q330 163 317 151Q331 111 333 58Z" fill="#0c0d12" stroke="#17171b" strokeWidth="5"/>
      <path d="M374 78Q410 105 412 164Q393 144 376 151Q385 111 374 78Z" fill={hair.color} stroke="#17171b" strokeWidth="5"/>
      <g fill="none" stroke={hair.accent} strokeWidth="4" strokeLinecap="round" opacity=".72"><path d="M246 142Q263 99 293 83M286 130Q300 99 304 83M343 89Q360 111 354 143M380 106Q399 129 396 151"/></g>
      {topknot && <g><path d="M281 81Q263 26 310 18Q365 8 370 54Q374 79 345 94L329 72Q351 51 332 40Q304 29 302 75Z" fill={url("hair")} stroke="#17171b" strokeWidth="9"/><path d="M298 50Q324 68 354 48M291 76Q320 93 353 76" fill="none" stroke={hair.accent} strokeWidth="5"/></g>}
      {longHair && <g fill="none" stroke={hair.accent} strokeWidth="3" opacity=".7"><path d="M217 208Q193 344 215 452M423 208Q447 344 425 452M228 248Q218 340 234 401M412 248Q422 340 406 401"/></g>}

      {/* Headwear */}
      {parts.headwear === "headwear-hat" && <g><path d="M190 113Q320 29 450 113L431 139Q320 103 209 139Z" fill={headwear.color} stroke="#17171b" strokeWidth="9"/><path d="M207 114Q320 74 433 114M221 124Q320 91 419 124" fill="none" stroke={headwear.accent} strokeWidth="4"/></g>}
      {parts.headwear === "headwear-pin" && <g><path d="M345 65L431 42" stroke={headwear.color} strokeWidth="8" strokeLinecap="round"/><path d="M427 42l12-10-2 17z" fill={headwear.accent}/><circle cx="345" cy="65" r="9" fill={headwear.accent} stroke="#17171b" strokeWidth="4"/></g>}

      {/* Separate neck accessories */}
      {parts.accessory === "accessory-jade" && <g><path d="M285 353Q320 402 355 353" fill="none" stroke={accessory.accent} strokeWidth="6"/><path d="M320 389L301 416 320 448 339 416Z" fill={accessory.color} stroke="#17171b" strokeWidth="6"/><path d="M320 397L320 438M308 416h24" stroke={accessory.accent} strokeWidth="3"/></g>}
      {parts.accessory === "accessory-beads" && <g fill={accessory.color} stroke="#17171b" strokeWidth="3">{Array.from({length:13},(_,i)=>{const a=Math.PI*(.08+i*.84/12);return <circle key={i} cx={320+Math.cos(a)*62} cy={356+Math.sin(a)*49} r="7"/>;})}</g>}

      {/* Weapon is a distinct foreground layer */}
      {parts.weapon === "weapon-straight-sword" && <g transform="translate(500 690) rotate(17)"><path d="M-8 4L-5-420 0-454 5-420 8 4Z" fill={url("steel")} stroke="#17171b" strokeWidth="5"/><path d="M0-438V-22" stroke="#fff" strokeWidth="3" opacity=".75"/><path d="M-36 0Q0 13 36 0L30 16Q0 27-30 16Z" fill={weapon.accent} stroke="#17171b" strokeWidth="5"/><path d="M-7 18H7V92H-7Z" fill="#74503a" stroke="#17171b" strokeWidth="4"/><path d="M-8 35L8 48M-8 58L8 71" stroke="#d2b27e" strokeWidth="4"/><path d="M0 92l-15 18 15-5 15 5Z" fill="#b58d57" stroke="#17171b" strokeWidth="3"/></g>}
      {parts.weapon === "weapon-sheathed" && <g transform="translate(478 570) rotate(-18)"><path d="M-13-190Q0-202 13-190L10 140Q0 157-10 140Z" fill={weapon.color} stroke="#17171b" strokeWidth="7"/><path d="M-12-155L12-155M-11 115L11 115" stroke={weapon.accent} strokeWidth="7"/><path d="M-7 140H7V190H-7Z" fill="#73513c" stroke="#17171b" strokeWidth="5"/></g>}
      {parts.weapon === "weapon-spear" && <g transform="translate(500 740) rotate(8)"><path d="M-6 0L-4-590H4L6 0Z" fill="#795b40" stroke="#17171b" strokeWidth="5"/><path d="M0-650L-22-582 0-598 22-582Z" fill={url("steel")} stroke="#17171b" strokeWidth="5"/><path d="M-17-587L0-615 17-587" fill="none" stroke={weapon.accent} strokeWidth="4"/><path d="M-18-570Q0-555 18-570" fill="none" stroke="#a84f43" strokeWidth="8"/></g>}

      <g fill="none" stroke="#eee3d2" strokeWidth="2" opacity=".24"><path d="M178 489q-15 22-12 39m296-39q15 22 12 39M239 745q26 13 53 3m56 0q27 10 53-3M260 386q-13 25-18 49m138-49q13 25 18 49"/></g>
      <rect width="640" height="800" fill={url("grain")} opacity=".52"/>
      <rect width="640" height="800" fill={url("vignette")}/>
      <path d="M18 18H622V782H18Z" fill="none" stroke="#d2b58a" strokeOpacity=".3" strokeWidth="2"/>
    </svg>
  );
}

export default function CharacterAssetCanvas({ parts, size = 190, label = "Modular manhwa character", onCanvasReady }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = exportCanvasRef.current;
    if (!canvas) return;
    canvas.width = 1280;
    canvas.height = 1600;
    onCanvasReady?.(canvas);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);

  useEffect(() => {
    const svg = svgRef.current;
    const canvas = exportCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!svg || !canvas || !context) return;
    const markup = new XMLSerializer().serializeToString(svg);
    const objectUrl = URL.createObjectURL(new Blob([markup], {type:"image/svg+xml;charset=utf-8"}));
    const image = new Image();
    let cancelled = false;
    image.onload = () => {
      if (!cancelled) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
      }
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;
    return () => { cancelled = true; URL.revokeObjectURL(objectUrl); };
  }, [parts]);

  return (
    <Box sx={{position:"relative",width:size,height:size*1.25,mx:"auto",overflow:"hidden",borderRadius:2,border:"1px solid rgba(194,161,107,.38)",bgcolor:"#151c1d",boxShadow:"0 12px 35px rgba(0,0,0,.28)"}}>
      <svg ref={svgRef} viewBox="0 0 640 800" width="640" height="800" style={{width:"100%",height:"100%",display:"block"}}>
        <ManhwaCharacter parts={parts} title={label}/>
      </svg>
      <canvas ref={exportCanvasRef} width={1280} height={1600} aria-hidden="true" style={{display:"none"}}/>
    </Box>
  );
}
