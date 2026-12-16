/* Warmane and Wrath item-link import. Also used by the local Armory adapter. */
globalThis.gearImportFactory=()=>{
  "use strict";
  // 3.3.5a SpellItemEnchantment.ID -> Src_ItemID. Numeric pairs cross-checked
  // against the two pinned data sources listed in README.md.
  const gemItems={
    2686:23233,2687:23234,2688:23235,2689:23359,2690:23094,2691:23095,2692:23096,2693:23097,2694:23113,2695:23114,
    2696:23115,2697:23116,2698:23118,2699:23119,2700:23120,2701:23121,2703:23364,2704:23366,2705:23099,2706:23105,
    2707:23106,2708:23108,2709:23109,2710:23110,2711:23111,2725:24027,2726:24028,2727:24029,2728:24030,2729:24031,
    2730:24032,2731:24033,2732:24035,2733:24037,2734:24047,2735:24048,2736:24050,2737:24052,2738:24054,2739:24055,
    2740:24056,2741:24057,2742:24060,2743:24062,2744:24065,2752:23098,2753:24058,2754:24036,2755:23100,2756:24061,
    2757:23104,2758:24067,2759:24053,2760:23101,2761:24059,2762:23103,2763:24066,2764:24051,2765:24039,2827:25890,
    2828:25893,2829:25894,2830:25895,2831:25896,2832:25897,2833:25898,2834:25899,2835:25901,2891:27679,2894:27774,
    2896:27777,2897:27782,2898:27785,2899:27786,2911:28117,2912:28118,2913:28119,2914:28120,2915:28122,2916:28123,
    2917:27864,2918:27786,2921:27809,2922:27811,2923:27820,2924:27812,2942:28290,2943:28360,2944:28361,2945:28362,
    2946:28363,2947:22460,2948:22459,2949:28388,2950:28389,2956:28458,2957:28459,2958:28460,2959:28461,2960:28462,
    2961:28463,2962:28464,2963:28465,2964:28466,2965:28467,2966:28468,2967:28469,2968:28470,2969:28556,2970:28557,
    2971:28595,3045:30546,3046:30547,3047:30548,3048:30549,3049:30550,3050:30551,3051:30552,3052:30553,3053:30554,
    3054:30555,3055:30556,3056:30558,3057:30559,3058:30560,3059:30562,3060:30563,3061:30564,3062:30565,3063:30566,
    3064:30572,3065:30571,3066:30573,3067:30574,3068:30575,3069:30581,3070:30582,3071:30583,3072:30584,3073:30585,
    3074:30586,3075:30587,3076:30588,3077:30589,3078:30590,3079:30591,3080:30592,3081:30593,3082:30594,3083:30600,
    3084:30601,3085:30602,3086:30603,3087:30604,3088:30605,3089:30606,3090:30607,3091:30608,3099:31116,3100:31117,
    3101:31118,3103:30598,3104:31860,3105:31861,3106:31862,3107:31863,3108:31864,3109:31865,3110:31866,3111:31867,
    3112:31868,3113:31869,3115:32193,3116:32194,3117:32195,3118:32196,3119:32197,3120:32198,3121:32199,3122:32200,
    3123:32201,3124:32202,3125:32203,3126:32204,3127:32205,3128:32206,3129:32207,3130:32208,3131:32209,3132:32210,
    3133:32211,3134:32212,3135:32213,3136:32214,3137:32215,3138:32216,3139:32217,3140:32218,3141:32219,3142:32220,
    3143:32221,3144:32222,3145:32223,3146:32224,3147:32225,3148:32226,3154:32409,3155:32410,3156:32634,3157:32635,
    3158:32636,3159:32637,3160:32638,3161:32639,3162:32640,3163:32641,3197:32735,3201:32833,3202:32836,3206:33060,
    3207:33130,3208:33131,3209:33132,3210:33133,3211:33134,3212:33135,3213:33136,3214:33137,3215:33138,3216:33139,
    3217:33140,3218:33141,3219:33142,3220:33143,3221:33144,3226:33782,3242:34142,3254:34143,3261:34220,3262:34256,
    3264:34627,3268:34831,3270:35315,3271:35316,3272:35318,3274:35501,3275:35503,3276:35487,3277:35488,3278:35489,
    3280:35707,3281:35487,3282:35488,3283:35489,3284:35758,3285:35759,3286:35760,3287:35761,3292:36766,3293:36767,
    3317:37430,3318:37503,3321:38292,3324:34835,3333:38498,3334:38538,3335:38545,3336:38546,3337:38547,3338:38548,
    3339:38549,3340:38550,3371:39900,3374:39905,3375:39906,3376:39907,3377:39908,3378:39909,3379:39910,3380:39911,
    3381:39912,3382:39914,3383:39915,3384:39916,3385:39917,3386:39918,3387:39919,3388:39920,3389:39927,3390:39932,
    3391:39933,3392:39934,3393:39935,3394:39936,3395:39937,3396:39938,3397:39939,3398:39940,3399:39941,3400:39942,
    3401:39943,3402:39944,3403:39945,3404:39946,3405:39947,3406:39953,3407:39949,3408:39950,3409:39951,3410:39952,
    3411:39948,3412:39954,3413:39955,3414:39956,3415:39957,3416:39958,3417:39959,3418:39964,3419:39965,3420:39966,
    3421:39967,3422:39960,3423:39961,3424:39962,3426:39963,3427:39968,3428:39974,3429:39975,3430:39976,3431:39977,
    3432:39978,3433:39979,3434:39980,3435:39981,3436:39982,3437:39983,3438:39984,3439:39985,3440:39986,3441:39988,
    3442:39989,3443:39990,3444:39991,3445:39992,3446:39996,3447:39997,3448:39998,3449:39999,3450:40000,3451:40001,
    3452:40002,3453:40003,3454:40008,3455:40009,3456:40010,3457:40011,3458:40012,3459:40013,3460:40014,3461:40015,
    3462:40016,3463:40017,3464:40022,3465:40023,3466:40025,3467:40029,3468:40031,3469:40032,3470:40033,3471:40034,
    3472:40026,3473:40027,3474:40024,3475:40030,3476:40028,3477:40037,3478:40038,3479:40039,3480:40040,3481:40041,
    3482:40043,3483:40044,3484:40045,3485:40046,3486:40047,3487:40048,3488:40049,3489:40050,3490:40051,3491:40052,
    3492:40053,3493:40054,3494:40055,3495:40056,3496:40057,3497:40058,3498:40059,3499:40085,3500:40086,3501:40088,
    3502:40089,3503:40090,3504:40091,3505:40092,3506:40095,3507:40099,3508:40102,3509:40104,3510:40094,3511:40096,
    3512:40100,3513:40103,3514:40105,3515:40098,3516:40101,3517:40106,3518:40111,3519:40112,3520:40113,3521:40114,
    3522:40115,3523:40116,3524:40118,3525:40117,3526:40123,3527:40124,3528:40125,3529:40126,3530:40127,3531:40128,
    3532:40119,3533:40120,3534:40121,3535:40122,3536:40129,3537:40130,3538:40132,3539:40136,3540:40138,3541:40139,
    3542:40141,3543:40140,3544:40131,3545:40133,3546:40134,3547:40137,3548:40135,3549:40142,3550:40143,3551:40144,
    3552:40145,3553:40146,3554:40147,3555:40148,3556:40149,3557:40150,3558:40151,3559:40152,3560:40153,3561:40154,
    3563:40155,3564:40156,3565:40157,3566:40158,3567:40159,3568:40160,3569:40161,3570:40162,3571:40163,3572:40164,
    3573:40165,3574:40166,3575:40167,3576:40168,3577:40169,3578:40170,3579:40171,3580:40172,3581:40173,3582:40174,
    3583:40175,3584:40176,3585:40177,3586:40178,3587:40179,3588:40180,3589:40181,3590:40182,3591:40232,3621:41285,
    3622:41307,3623:41333,3624:41335,3625:41339,3626:41395,3627:41401,3628:41398,3631:41396,3632:41375,3633:41376,
    3634:41377,3635:41378,3636:41379,3637:41380,3638:41381,3639:41382,3640:41385,3641:41389,3642:41397,3643:41400,
    3644:41434,3646:41439,3647:41437,3648:41435,3649:41432,3650:41438,3651:41433,3652:41436,3653:41442,3654:41440,
    3655:41441,3656:41443,3657:41448,3658:41449,3659:41446,3660:41447,3661:41444,3662:41445,3663:41454,3664:41450,
    3665:41456,3666:41462,3667:41460,3668:41458,3669:41453,3670:41451,3671:41461,3672:41459,3673:41457,3674:41455,
    3675:41452,3677:41485,3678:41501,3679:41496,3680:41487,3681:41492,3682:41488,3683:41483,3684:41499,3685:41489,
    3686:41484,3687:41491,3688:41493,3689:41494,3690:41495,3691:41502,3692:41486,3693:41497,3694:41500,3695:41490,
    3696:41482,3697:41498,3698:41470,3699:41468,3700:41464,3701:41467,3702:41466,3703:41475,3704:41481,3705:41473,
    3706:41479,3707:41480,3708:41476,3709:41472,3710:41477,3711:41463,3712:41469,3713:41471,3714:41465,3715:41478,
    3716:41474,3732:42142,3733:42143,3734:42144,3735:42145,3736:42146,3737:42148,3738:42149,3739:42150,3740:42151,
    3741:42152,3742:42156,3743:42157,3744:42158,3745:42153,3746:42154,3747:42155,3749:42701,3750:42702,3767:41429,
    3792:44066,3798:44076,3799:44078,3800:44082,3801:44081,3802:44084,3803:44087,3804:44088,3805:44089,3861:45862,
    3862:45879,3863:45880,3864:45881,3865:45882,3866:45883,3867:45987,3879:49110,
  };
  const fields=['id','itemId','item_id','itemID','itemid','item','effectId','effect_id',
    'gemId','gemID','gem_id','gem','enchantId','enchantID','enchant_id','link','itemLink','item_link','rel','href','url'];
  function idOf(value){
    if(value&&typeof value==='object'){
      for(const field of fields){
        const child=value[field];
        if(child!=null&&child!==value){
          const id=idOf(child);
          if(id)return id;
        }
      }
      return 0;
    }
    const raw=String(value??'').trim();
    const match=raw.match(/(?:item[:=]|\/item\/)(\d+)/i)??raw.match(/^#?(\d+)$/);
    const id=Number(match?.[1]);
    return Number.isSafeInteger(id)&&id>0?id:0;
  }
  function gemId(value){
    // A socket object may have an ID of its own in addition to its gem.
    const id=idOf(value?.gem??value?.gemId??value?.gemID??value?.gem_id??value);
    // Keep unfamiliar IDs visible for review instead of reporting an empty socket.
    return gemItems[id]??id;
  }
  function indexedGems(value,container=false){
    const pattern=container?/^(?:(?:gem(?:_?id)?|socket|slot)_?)?(\d+)$/i:/^gem(?:_?id)?_?(\d+)$/i;
    const entries=[];
    for(const [key,gem] of Object.entries(value)){
      const match=key.match(pattern);
      if(match)entries.push([Number(match[1]),gem]);
    }
    if(!entries.length)return container?Object.values(value):undefined;
    const offset=entries.some(([i])=>i===0)?0:1;
    const gems=[];
    for(const [i,gem] of entries){
      if(i-offset>=4){
        if(gemId(gem))throw Error('Check the gem position. Wrath items have at most four sockets.');
      }else gems[i-offset]=gem;
    }
    return gems;
  }
  function gemList(value){
    if(typeof value==='string'){
      const raw=value.trim();
      value=/^[\d:,;\s]+$/.test(raw)?raw.split(/\s*[:,;]\s*|\s+/):[raw];
    }
    if(Array.isArray(value?.items))value=value.items;
    if(value&&typeof value==='object'&&!Array.isArray(value)){
      const single=idOf(value)||value.socketIndex!=null||value.socket_index!=null;
      value=single?[value]:indexedGems(value,true);
    }
    const ids=[];
    if(Array.isArray(value)){
      for(const [i,v] of value.entries()){
        const pos=Number(v?.socketIndex??v?.socket_index??i);
        const id=gemId(v);
        if(!Number.isInteger(pos)||pos<0||pos>=4){
          if(id)throw Error('Check the gem position. Wrath items have at most four sockets.');
          continue;
        }
        if(id&&ids[pos]&&id!==ids[pos])throw Error('Conflicting gems in socket '+(pos+1)+'.');
        if(id||!ids[pos])ids[pos]=id;
      }
    }else ids.push(gemId(value));
    while(ids.length&&!ids.at(-1))ids.pop();
    return Array.from(ids,id=>id||0);
  }
  function linkData(value){
    if(typeof value!=='string')return null;
    const link=value.replace(/&(?:amp|#0*38|#x0*26);/gi,'&');
    // 3.3.5 item strings have exactly four socket fields before suffix and unique ID.
    const wow=link.match(/item:(\d+):([\d:]+)/i);
    if(wow){
      const parts=wow[2].split(':');
      return {id:idOf(wow[1]),enchant:idOf(parts[0]),gems:gemList(parts.slice(1,5))};
    }
    const id=idOf(link);
    if(!id)return null;
    const param=key=>link.match(new RegExp('(?:[?&;#]|^)'+key+'=([^&#"\'<>\\s]*)','i'))?.[1];
    const raw=param('gems?')?.replace(/%3a/ig,':').replace(/%2c/ig,',');
    return {id,enchant:idOf(param('ench(?:ant)?')),gems:gemList(raw)};
  }
  function itemRecord(value){
    const id=idOf(value);
    if(!id)return null;
    const x=typeof value==='object'?(value.item&&typeof value.item==='object'?{...value.item,...value}:value):{};
    const links=[value,x.item,x.id,x.rel,x.itemLink,x.item_link,x.link,x.href,x.url]
      .map(linkData).filter(l=>l?.id===id);
    let gems=x.gems??x.gemIds??x.gemIDs??x.gem_ids??x.gem??x.gemId??x.gemID??x.gem_id;
    if(gems==null)gems=indexedGems(x);
    if(gems==null&&Array.isArray(x.sockets)){
      // Socket colors (e.g. [1,4]) are item metadata, not installed gem IDs.
      const embedded=x.sockets.map(s=>{
        const gem=s?.gem??s?.gemId??s?.gemID??s?.gem_id??(idOf(s)>8?s:null);
        const socketIndex=s?.socketIndex??s?.socket_index;
        return gem!=null&&socketIndex!=null?{gem,socketIndex}:gem;
      });
      if(embedded.some(v=>v!=null))gems=embedded;
    }
    const enchant=x.enchant??x.enchantId??x.enchantID??x.enchant_id??x.enchants??x.ench??links.find(l=>l.enchant)?.enchant;
    return {...x,id,name:typeof x.name==='string'?x.name:'',
      gems:gems==null?links.find(l=>l.gems.length)?.gems||[]:gemList(gems),
      enchant:idOf(Array.isArray(enchant)?enchant[0]:enchant)};
  }

  // Maximum rank in each WoWSims talent position, in tree order. Check
  // the complete layout before applying an Armory page to a character.
  // Pinned ui/core/talents/trees/*.json and db.json glyphIds (see README).
  const rankLimits={
    warrior:["3522332123335155232212213231251","325553135525312253122511351","253351225223212521332113321"],
    deathknight:["2355321533333313231223131351","32525351352233112331233131351","2352323351232152233151213133151"],
    druid:["5532233125331333213335311231","553232132322212353123333313511","235533312531522531353313251"],
    hunter:["55233221525212253132531351","235335231235213233135231351","5323332513233331533135321331"],
    mage:["235325233122332153323132515321","2355232312323331253122321351","3533233313233133232152231351"],
    paladin:["55352152322213253133515221","55325135223152321333312321","55232251223331322133231331"],
    priest:["5533223133322512331323231251","235551332322152531325331351","325323251223112323152311351"],
    rogue:["325323125352132522133331351","3252352152235515223122521251","5322232133322121353135231251"],
    shaman:["5533351523213351322331351","32525233135521333231131231251","55235331335313551122331251"],
    warlock:["2352222231223511253512331151","233223331135212533135231351","55233215223331351335231351"],
  };
  const glyphItems={
    52648:43361,54733:40909,54743:40912,54754:40913,54756:40922,54760:40924,54810:40896,54811:40897,54812:40899,
    54813:40900,54815:40901,54818:40902,54821:40903,54824:40906,54825:40914,54826:40915,54828:40921,54829:40923,
    54830:40919,54831:40920,54832:40908,54845:40916,54922:41092,54923:41095,54924:41096,54925:41094,54926:41097,
    54927:41098,54928:41099,54929:41100,54930:41101,54931:41102,54934:41103,54935:41104,54936:41105,54937:41106,
    54938:41107,54939:41108,54940:41109,54943:41110,55436:41541,55437:41517,55438:41535,55439:41527,55440:41534,
    55441:41538,55442:41526,55443:41547,55444:41540,55445:41542,55446:41539,55447:41531,55448:41537,55449:41518,
    55450:41530,55451:41532,55452:41552,55453:41536,55454:41524,55455:41529,55456:41533,55672:42408,55673:42403,
    55674:42411,55675:42396,55676:42410,55677:42397,55678:42399,55679:42400,55680:42409,55681:42406,55682:42414,
    55683:42401,55684:42398,55685:42417,55686:42402,55687:42415,55688:42405,55689:42407,55690:42412,55691:42404,
    55692:42416,56216:42469,56217:42463,56218:42455,56224:42462,56226:42466,56228:42464,56229:42468,56231:42470,
    56232:42457,56233:42472,56235:42454,56238:42461,56240:42467,56241:42456,56242:42453,56244:42458,56246:42459,
    56247:42473,56248:42465,56249:42460,56250:42471,56360:42734,56363:42735,56364:42753,56365:42737,56366:42748,
    56367:42750,56368:42739,56369:42740,56370:42742,56371:42747,56372:42744,56373:42754,56374:42746,56375:42752,
    56376:42741,56377:42745,56380:42738,56381:42736,56382:42751,56383:42749,56384:42743,56414:43868,56416:43869,
    56420:43867,56798:42970,56799:42960,56800:42956,56801:42969,56802:42961,56803:42962,56804:42963,56805:42971,
    56806:42959,56807:42967,56808:42954,56809:42966,56810:42973,56811:42974,56812:42964,56813:42955,56814:42965,
    56818:42957,56819:42968,56820:42958,56821:42972,56824:42897,56826:42914,56828:42911,56829:42907,56830:42902,
    56832:42912,56833:42900,56836:42910,56838:42916,56841:42898,56842:42915,56844:42904,56845:42905,56846:42908,
    56847:42906,56848:42917,56849:42913,56850:42903,56851:42901,56856:42909,56857:42899,57855:43335,57856:43316,
    57857:43331,57858:43334,57862:43332,57866:43338,57870:43350,57900:43354,57902:43356,57903:43351,57904:43355,
    57924:43339,57925:43364,57926:43357,57927:43360,57928:43359,57937:43365,57947:43368,57954:43369,57955:43367,
    57958:43340,57979:43366,57985:43342,57986:43373,57987:43370,58009:43371,58015:43372,58017:43343,58027:43377,
    58032:43376,58033:43378,58038:43380,58039:43379,58055:43344,58057:43388,58058:43381,58059:43385,58063:43386,
    58070:43390,58079:43389,58080:43392,58081:43391,58094:43394,58095:43395,58096:43396,58097:43397,58098:43399,
    58099:43398,58104:43400,58107:43393,58228:43374,58353:43429,58355:43413,58356:43430,58357:43418,58364:43424,
    58365:43420,58366:43414,58367:43416,58368:43421,58369:43412,58370:43432,58372:43417,58375:43425,58376:43426,
    58377:43419,58382:43431,58384:43428,58385:43423,58386:43422,58387:43427,58388:43415,58613:43538,58616:43534,
    58618:43552,58620:43537,58623:43533,58625:43545,58629:43542,58631:43546,58635:43553,58640:43535,58642:43551,
    58647:43543,58657:43548,58669:43550,58671:43547,58673:43536,58676:43554,58677:43539,58680:43544,58686:43549,
    59219:43674,59289:43725,59307:43671,59309:43672,59327:43825,59332:43826,59336:43827,60200:43673,61205:44684,
    62080:44928,62126:44920,62132:44923,62135:44922,62210:44955,62259:43541,62969:45601,62970:45602,62971:45603,
    63055:45604,63056:45622,63057:45623,63065:45625,63066:45731,63067:45732,63068:45733,63069:45734,63086:45735,
    63090:45736,63091:45737,63092:45738,63093:45739,63095:45740,63218:45741,63219:45742,63220:45743,63222:45744,
    63223:45745,63224:45746,63225:45747,63229:45753,63231:45755,63235:45756,63237:45757,63246:45758,63248:45760,
    63249:45761,63252:45762,63253:45764,63254:45766,63256:45767,63268:45768,63269:45769,63270:45770,63271:45771,
    63273:45772,63279:45775,63280:45776,63291:45777,63298:45778,63302:45779,63303:45780,63304:45781,63309:45782,
    63310:45783,63312:45789,63320:45785,63324:45790,63325:45792,63326:45793,63327:45794,63328:45795,63329:45797,
    63330:45799,63331:45800,63332:45803,63333:45804,63334:45805,63335:45806,65243:46372,67598:48720,68164:49084,
    70937:50045,70947:50077,71013:50125,
  };

  // Read only the Armory equipment layout and plain character fields. Never
  // render the imported markup, execute scripts or load images from a saved page.
  const slotMap=[0,1,2,3,4,null,null,5,6,7,8,9,10,11,12,13,14,15,16];
  const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').trim().replace(/\s+/g,' ');
  const normalize=s=>String(s??'').toLowerCase().replace(/[^a-z]/g,'');
  // Warmane has one glyph panel per talent group. Its spell IDs are not
  // the item IDs expected by WoWSims. Never fill unused slots with a preset.
  function readGlyphs(page,group){
    const panel=page.split(new RegExp('data-glyphs=["\']'+group+'["\']','i'))[1]
      ?.split(/data-glyphs=|<table\b/i,1)[0];
    if(!panel)return;
    const glyphs={},counts={major:0,minor:0},seen=new Set();
    for(const m of panel.matchAll(/<div\b[^>]*class=["']glyph (major|minor)["'][^>]*>([\s\S]*?)<\/div>/gi)){
      const kind=m[1].toLowerCase(),spell=m[2].match(/\bspell=(\d+)/i)?.[1];
      if(!spell&&!plain(m[2]))continue;
      const id=glyphItems[spell];
      if(!id||seen.has(id)||++counts[kind]>3)return;
      seen.add(id);
      glyphs[kind+counts[kind]]=id;
    }
    if(seen.size||/Major Glyphs/i.test(panel)&&/Minor Glyphs/i.test(panel))return glyphs;
  }
  function readBuilds(page,character){
    const limits=rankLimits[normalize(character.class)];
    if(!Array.isArray(limits))throw Error('Unknown Armory talent class.');
    const builds=[],seen=new Set();
    // The selected tab is the page default. It does not identify the active build.
    for(const part of page.split(/<div\b[^>]*\bid=["']spec-(?=\d+["'])/i).slice(1)){
      const group=part.match(/^([01])["']/)?.[1];
      const trees=part.split(/\bclass=["']talent-tree["']/i).slice(1);
      if(group==null||seen.has(group)||trees.length!==3)throw Error('Duplicate or incomplete Armory talent group.');
      seen.add(group);
      const points=[];
      const allocation=trees.map((tree,i)=>{
        const ranks=[...tree.matchAll(/class=["']talent-points\b[^"']*["'][^>]*>\s*(\d)\s*\/\s*(\d)\s*</gi)];
        if(ranks.map(r=>r[2]).join('')!==limits[i]||ranks.some(r=>+r[1]>+r[2]))
          throw Error('Unrecognized talent layout. Save the complete Wrath talents page.');
        const total=ranks.reduce((n,r)=>n+Number(r[1]),0);
        const reported=tree.match(/class=["']talent-tree-info["'][^>]*>[\s\S]*?<\/span>[^<]*<span[^>]*>\s*(\d+)\s*<\/span>/i);
        if(!reported||Number(reported[1])!==total)throw Error('Armory talent totals disagree.');
        points.push(total);
        return ranks.map(r=>r[1]).join('').replace(/0+$/,'');
      });
      if(points.reduce((a,b)=>a+b,0)>71)throw Error('Too many points for Wrath talents.');
      if(points.some(Boolean))builds.push({points,talentsString:allocation.join('-').replace(/-+$/,''),
        glyphs:readGlyphs(page,group)});
    }
    if(!builds.length||builds.length>2)throw Error('No usable Armory talent groups.');
    return {...character,armoryBuilds:builds};
  }
  function attachTalents(character,details){
    if(!character?.equipment||!Array.isArray(character.talents)||!Array.isArray(details?.armoryBuilds)||
       ['name','realm','class','race'].some(field=>normalize(character[field])!==normalize(details[field]))||
       Number(character.level)!==Number(details.level))
      throw Error('Choose a matching Armory summary and talents page for the same character.');
    // Join by the points in all three trees, even if the page order changed.
    let attached=0;
    const talents=character.talents.map(t=>{
      if(!Array.isArray(t?.points))return t;
      const matches=details.armoryBuilds.filter(b=>b.points.join('/')===t.points.join('/'));
      if(matches.length!==1)return t;
      attached++;
      const {points,talentsString,glyphs}=matches[0];
      return {...t,points,talentsString,glyphs};
    });
    if(!attached)throw Error('No matching talents. Save both pages again after changing builds.');
    return {...character,talents};
  }
  function buildFor(character,tree){
    const builds=Array.isArray(character?.talents)?character.talents.filter(t=>
      Array.isArray(t?.points)&&t.points.length===3&&t.points.indexOf(Math.max(...t.points))===tree):[];
    // A summary alone contains only totals. Never infer individual ranks
    // or guess between two builds that share their dominant tree.
    if(builds.length!==1)return null;
    const {points,talentsString,glyphs}=builds[0];
    const limits=rankLimits[normalize(character.class)];
    if(!Array.isArray(limits)||typeof talentsString!=='string'||!/^([0-5]*-){0,2}[0-5]+$/.test(talentsString))return null;
    const ranks=talentsString.split('-');
    if(limits.some((max,i)=>{
      const row=ranks[i]||'';
      return row.length>max.length||[...row].some((v,j)=>v>max[j])||
        [...row].reduce((n,c)=>n+Number(c),0)!==points[i];
    })||points.reduce((a,b)=>a+b,0)>71)return null;
    return {points,talentsString,glyphs};
  }
  function readArmory(html){
    const page=html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
    const title=page.match(/<title[^>]*>\s*Warmane Armory\s*\|\s*Character\s+([a-z]+)\s*@\s*([a-z]+)\s*<\/title>/i);
    const summary=page.match(/class=["']level-race-class["'][^>]*>([^<]*)</i);
    const identity=summary&&plain(summary[1]).match(/^Level (\d+) (Blood Elf|Night Elf|[a-z]+) ([a-z ]+),/i);
    if(!title||!identity)throw Error('Choose a saved Warmane character summary page or a character JSON file.');
    const character={name:title[1],realm:title[2],level:identity[1],race:identity[2],class:identity[3]};
    const slots=page.split(/<div\b[^>]*\bclass=["']item-slot["'][^>]*>/i).slice(1);
    if(!slots.length&&/\bclass=["']talents-container\b/i.test(page))return readBuilds(page,character);
    if(slots.length!==slotMap.length)throw Error('Incomplete Armory layout. Save the full character summary page to preserve equipment positions.');
    const equipment=[];
    for(const [i,part] of slots.entries()){
      const slot=slotMap[i];
      if(slot===null)continue; // shirt and tabard
      const tag=part.split(/<\/div>/i,1)[0].match(/<a\b[^>]*>/i)?.[0];
      const read=field=>tag?.match(new RegExp('\\s'+field+'\\s*=\\s*(["\'])(.*?)\\1','is'))?.[2];
      const rel=read('rel'),href=read('href');
      if(!idOf(rel)&&(!href||href.startsWith('#')||href.endsWith('#self')))continue;
      if(idOf(href)&&idOf(rel)&&idOf(href)!==idOf(rel))throw Error('Conflicting Armory item IDs in slot '+(slot+1)+'.');
      const item=itemRecord({rel,href});
      if(!item)throw Error('Unrecognized Armory item in slot '+(slot+1)+'.');
      equipment.push({slot,item:item.id,gems:item.gems,enchant:item.enchant});
    }
    if(!equipment.length)throw Error('No equipped items found on the Armory page.');
    const skills=kind=>{
      const section=page.split(new RegExp('class=["\']'+kind+'["\']','i'))[1]?.split(/<h3\b/i,1)[0]||'';
      return [...section.matchAll(/class=["']text["'][^>]*>([^<]+)<span\b[^>]*>([^<]+)<\/span>/gi)]
        .map(m=>({name:plain(m[1]),numbers:plain(m[2]).split('/').map(Number)}))
        .filter(row=>row.numbers.every(Number.isFinite));
    };
    return {...character,
      talents:skills('specialization').map(({name,numbers})=>({tree:name,points:numbers})),
      professions:skills('profskills').map(({name,numbers})=>({name,skill:numbers[0]})),
      equipment,slotScheme:'sim0',source:'Warmane Armory · equipment links'};
  }
  function armoryUrl(name,realm,json=false){
    if(typeof name!=='string'||!/^[a-z]{2,24}$/i.test(name)||!['Icecrown','Lordaeron','Onyxia','Blackrock'].includes(realm))
      throw Error('Enter a valid character name and realm.');
    return 'https://armory.warmane.com/'+(json?'api/':'')+'character/'+name+'/'+realm+'/summary';
  }
  const talentsUrl=(name,realm)=>armoryUrl(name,realm).replace(/summary$/,'talents');
  async function fetchCharacter(name,realm,request=fetch){
    const options=()=>({credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
    const url=armoryUrl(name,realm);
    const matches=c=>c?.name?.toLowerCase()===name.toLowerCase()&&c.realm===realm;
    try{
      const page=await request(url,options());
      if(page.ok){
        const character=readArmory(await page.text());
        if(matches(character)&&character.equipment){
          if(character.talents.length&&Number(character.level)===80)try{
            const response=await request(talentsUrl(name,realm),{...options(),signal:AbortSignal.timeout(6000)});
            if(response.ok)return attachTalents(character,readArmory(await response.text()));
          }catch(_){/* Optional details must never discard verified equipment. */}
          return character;
        }
      }
    }catch(_){/* Try the summary API if the equipment page is unavailable. */}
    const response=await request(armoryUrl(name,realm,true),options());
    if(!response.ok)throw Error('Armory HTTP '+response.status);
    const json=await response.json();
    if(!matches(json)||!Array.isArray(json.equipment))throw Error('No matching Armory character found.');
    return {...json,source:'Warmane API · check for unreported gems and enchants'};
  }
  return {idOf,itemRecord,gemId,readArmory,armoryUrl,talentsUrl,attachTalents,buildFor,fetchCharacter};
};
globalThis.GearImport=globalThis.gearImportFactory();
