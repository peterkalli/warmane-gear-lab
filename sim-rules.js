/*
 * WotLK rules shared by the library, import path, worker and tests.
 * Enum tables and meta requirements adapted from Poli93/wotlk
 * 563e4a08cb15729f1fdcbcf68e6d68224553bfef, ui/core/proto_utils.
 * See licenses/WOWSIMS-LICENSE.txt.
 */
globalThis.gearRulesFactory=()=>{
  "use strict";
  const classes={druid:1,hunter:2,mage:3,paladin:4,priest:5,rogue:6,shaman:7,warlock:8,warrior:9,deathknight:10};
  const races={bloodelf:1,draenei:2,dwarf:3,gnome:4,human:5,nightelf:6,orc:7,tauren:8,troll:9,undead:10};
  const professions={alchemy:1,blacksmithing:2,enchanting:3,engineering:4,herbalism:5,inscription:6,jewelcrafting:7,leatherworking:8,mining:9,skinning:10,tailoring:11};
  const clean=x=>String(x??"").toLowerCase().replace(/[^a-z0-9]/g,"");
  function enumValue(value,map,prefix=""){
    const name=clean(value).replace(new RegExp("^"+prefix),"");
    if(/^\d+$/.test(name))return Number(name);
    return Object.hasOwn(map,name)?map[name]:0;
  }
  const eligibleRaces=[[],[6,8],[1,2,3,6,7,8,9],[1,2,4,5,9,10],[1,2,3,5],
    [1,2,3,5,6,9,10],[1,3,4,5,6,7,9,10],[2,7,8,9],[1,4,5,7,10],
    [2,3,4,5,6,7,8,9,10],[1,2,3,4,5,6,7,8,9,10]];
  // WoWSims race IDs and UIItem.FactionRestriction from proto/ui.proto.
  const factionForRace=[0,2,1,1,1,1,1,2,2,2,2];
  const maxArmor=[0,2,3,1,4,1,2,3,1,4,4];
  const weapons=[[],[2,3,4,5,6,8],[1,2,3,5,6,8,9],[2,5,8,9],[1,4,5,6,7,9],
    [2,4,5,8],[1,2,3,4,5,9],[1,2,3,4,5,7,8],[2,5,8,9],[1,2,3,4,5,6,7,8,9],[1,4,5,6,9]];
  const twoHand=[[],[4,6,8],[1,6,8,9],[8],[1,4,6,9],[8],[],[1,4,8],[8],[1,4,6,8,9],[1,4,6,9]];
  const ranged=[[],[4],[1,2,3],[8],[5],[8],[1,2,3,6],[7],[8],[1,2,3,6],[9]];
  const slotTypes=[1,2,3,4,5,6,7,8,9,10,11,11,12,12,13,13,14];
  function equipmentIssue(def,cls,slot,canDualShaman=false,race=0){
    if(!cls||!weapons[cls]||!def)return "";
    if(def.classAllowlist?.length&&!def.classAllowlist.includes(cls))return "restricted to another class";
    if(factionForRace[race]&&def.factionRestriction&&def.factionRestriction!==factionForRace[race])
      return "restricted to the other faction";
    if(def.type===13){
      if(def.weaponType&&!weapons[cls].includes(def.weaponType))return "weapon type unavailable to this class";
      if(def.handType===4&&def.weaponType&&!twoHand[cls].includes(def.weaponType))return "unavailable two-handed weapon";
      if(slot===15&&![5,7].includes(def.weaponType)&&![2,6,9,10].includes(cls)&&!(cls===7&&canDualShaman))return "cannot dual wield with this build";
    }else if(def.type===14){
      if(def.rangedWeaponType&&!ranged[cls].includes(def.rangedWeaponType))return "ranged item or relic unavailable to this class";
    }else if(def.type!==4&&def.armorType>maxArmor[cls])return "armor type unavailable to this class";
    return "";
  }
  function enchantFits(e,item,cls){
    if(!item||!e)return false;
    if(e.type!==item.type&&!e.extraTypes?.includes(item.type))return false;
    if(cls&&e.classAllowlist?.length&&!e.classAllowlist.includes(cls))return false;
    if(e.enchantType===1&&item.handType!==4)return false;
    if((e.enchantType===2)!==(item.weaponType===7))return false;
    if(e.enchantType===4&&item.weaponType!==8)return false;
    if(item.weaponType===5)return false;
    return item.type!==14||[1,2,3].includes(item.rangedWeaponType);
  }
  // Prefer an effect ID in the correct slot, then resolve unambiguous aliases.
  function findEnchant(list,id,item,cls){
    const choices=list.filter(e=>[e.effectId,e.itemId,e.spellId].includes(id)&&enchantFits(e,item,cls));
    const exact=choices.find(e=>e.effectId===id);
    if(exact)return exact;
    return new Set(choices.map(e=>e.effectId)).size===1?choices[0]:null;
  }
  // Indices use the upstream red / yellow / blue order. A prismatic counts once for each.
  const minima={
    41285:[0,0,2],41307:[1,1,1],41333:[3,0,0],41335:[2,1,0],41377:[1,0,2],
    41339:[1,2,0],41375:[1,1,1],41376:[2,0,0],41378:[0,2,1],41379:[2,0,1],
    41380:[1,0,2],41381:[0,2,1],41382:[1,1,1],41385:[1,0,2],41389:[2,1,0],
    41395:[2,0,1],41396:[2,0,1],41397:[0,0,3],41398:[1,1,1],41400:[1,1,1],
    41401:[1,1,1],44076:[1,2,0],44078:[1,1,1],44081:[2,0,1],44082:[1,0,2],
    44084:[0,2,1],44087:[0,0,3],44088:[0,1,2],44089:[1,1,1],25899:[2,2,2],
    34220:[0,0,2],25890:[2,2,2],35503:[3,0,0],35501:[0,1,2],32641:[0,3,0],
    25901:[2,2,2],25896:[0,0,3],32409:[2,2,2],25894:[1,2,0],28557:[1,2,0],
    28556:[1,2,0],25898:[0,0,5],32410:[2,2,2]
  };
  function metaActive(id,counts){
    const red=counts[2]||0,blue=counts[3]||0,yellow=counts[4]||0;
    if(+id===25897)return red>blue;
    if(+id===25895)return red>yellow;
    if([25893,32640].includes(+id))return blue>yellow;
    const min=minima[id];
    return min?red>=min[0]&&yellow>=min[1]&&blue>=min[2]:null;
  }
  function addColor(counts,color){
    if([2,6,7,8].includes(color))counts[2]++;
    if([3,5,7,8].includes(color))counts[3]++;
    if([4,5,6,8].includes(color))counts[4]++;
  }
  function talentTree(talents){
    const points=String(talents||'').split('-').map(t=>[...t].reduce((n,c)=>n+Number(c),0));
    return Math.max(...points)>0?points.indexOf(Math.max(...points)):-1;
  }
  function hasTitansGrip(player){
    return player.class===classes.warrior&&player.talentsString?.split('-')[1]?.[26]==='1';
  }
  // WoWSims weapon type 7 and Wrath inventory type 14 both denote a shield.
  // A generic off-hand slot, holdable or second weapon is not enough.
  function isShield(item){
    if(!item)return false;
    const weapon=clean(item.weaponType??item.weapon_type).replace(/^weapontype/,'');
    const inventory=clean(item.inventoryType??item.inventory_type??item.inventorytype??
      item.equipLoc??item.equip_loc??item.inventoryTypeName).replace(/^invtype/,'');
    return weapon==='7'||weapon==='shield'||inventory==='14'||inventory==='shield';
  }
  function offHandWarning(key,offHand){
    if(isShield(offHand)){
      if(key==='warrior:fury')return 'Fury has a shield and no off-hand attacks. Equip both damage weapons in game and import again, or choose Protection for tank DPS.';
      if(key==='warrior:arms'||key==='paladin:retribution')return 'Shield equipped with a damage profile. Check your gear or choose Protection for tank DPS.';
    }
    if(key==='warrior:fury'&&!offHand?.id)return 'Fury has no off-hand weapon. Check both weapons before comparing DPS.';
    if((key==='warrior:protection'||key==='paladin:protection')&&!isShield(offHand))
      return 'Protection requires an equipped shield.';
    return '';
  }
  function presetFor(s){
    const key=s.classKey+":"+clean(s.spec);
    const aliases={"hunter:marksmanship":"hunter:mm","hunter:survival":"hunter:sv","hunter:beastmastery":"hunter:bm"};
    if(key==="deathknight:unholy"&&s.equipped?.items?.[15]?.id)return "deathknight:unholydw";
    if(key==="deathknight:blood"&&s.player?.tankDeathknight)return "deathknight:bloodtank";
    const talents=(s.player?.talentsString||s.armoryBuild?.talentsString)?.split('-');
    if(key==="rogue:combat"&&Number(talents?.[1]?.[8])>0)return "rogue:combatcqc";
    if(key==="mage:fire"&&Number(talents?.[2]?.[3])>0)return "mage:frostfire";
    if(s.player?.smitePriest&&key==="priest:discipline")return "priest:smite";
    return aliases[key]||key;
  }
  function configureEncounter(request,profile,key,options){
    const {raid,encounter}=request;
    const p=raid.parties[0].players[0],raidMode=options.environment!=="solo";
    if(raidMode){
      raid.buffs={giftOfTheWild:2,powerWordFortitude:2,strengthOfEarthTotem:2,arcaneBrilliance:true,
        divineSpirit:true,trueshotAura:true,leaderOfThePack:1,icyTalons:true,totemOfWrath:true,
        // The upstream raid preset supplies both armor buffs. Armored to
        // the Teeth converts part of this armor into Warrior attack power.
        devotionAura:2,stoneskinTotem:2,
        moonkinAura:2,wrathOfAirTotem:true,sanctifiedRetribution:true,bloodlust:options.bloodlust,
        strengthOfWrynn:options.environment==="icc"};
      raid.debuffs={judgementOfWisdom:true,faerieFire:2,curseOfElements:true,heartOfTheCrusader:true,
        shadowMastery:true,bloodFrenzy:true,mangle:true,sunderArmor:true};
      p.buffs={blessingOfKings:true,blessingOfMight:2,blessingOfWisdom:2,vampiricTouch:true};
      if(options.heroicPresence)raid.parties[0].buffs={heroicPresence:true};
    }
    const target=encounter.targets[0];
    target.mobType=options.mobType||"MobTypeGiant";
    if(profile.role==="tank"){
      raid.tanks=[{type:1,index:0}];
      target.tankIndex=0;
      p.inFrontOfTarget=true;
    }
    if(!raidMode){
      if(p.rogue?.options)p.rogue.options.honorOfThievesCritRate=0;
      if(p.mage?.options)p.mage.options.focusMagicPercentUptime=0;
      if(p.feralDruid?.options)p.feralDruid.options.assumeBleedActive=false;
    }
    // Both Shaman presets try a personal cast if external Bloodlust is absent.
    // Only managed encounters pass through here. Full exports own their APL.
    if((!options.bloodlust||!raidMode)&&p.rotation){
      const selfCast=options.bloodlust&&p.class===classes.shaman;
      function keep(action){
        const spell=action?.castSpell?.spellId;
        if([2825,32182].includes(Number(spell?.spellId)))return selfCast&&Number(spell.tag)!==-1;
        // A partial character import can wrap casts in schedules or sequences.
        if(action?.schedule?.innerAction)return keep(action.schedule.innerAction);
        const sequence=action?.sequence||action?.strictSequence;
        if(!sequence?.actions)return true;
        sequence.actions=sequence.actions.filter(keep);
        return sequence.actions.length>0;
      }
      for(const field of ["prepullActions","priorityList"]){
        if(p.rotation[field])p.rotation[field]=p.rotation[field].filter(row=>keep(row.action));
      }
    }
    if(options.consumes){
      const caster=[3,5,8].includes(p.class)||p.balanceDruid||p.elementalShaman;
      const tank=profile.role==="tank";
      p.consumes={flask:tank?4:caster?1:2,food:1};
      if(/^(deathknight:|paladin:|druid:feral)/.test(key))p.consumes.food=13;
      if(p.rogue)p.consumes.food=5;
      if(p.hunter||p.warlock||p.deathknight)p.consumes.petFood=1;
      if(options.consumes==="potions"){
        p.consumes.prepopPotion=tank?3:p.warlock||p.balanceDruid||p.shadowPriest||p.smitePriest||p.elementalShaman?5:4;
        p.consumes.defaultPotion=tank?3:p.warlock||p.elementalShaman?5:4;
      }
    }
  }
  // Only fill empty slots on a different item. The caller supplies a draft,
  // so incompatible or duplicate enhancements can never change the baseline.
  function copyUpgrades(base,draft,data,cls){
    const result={gems:0,enchants:0,skipped:0};
    const used=new Set();
    let eyes=0;
    for(const it of draft)for(const id of it?.gems||[]){
      if(id)used.add(id);
      if(data.gems.get(id)?.requiredProfession===7)eyes++;
    }
    for(const [slot,dest] of draft.entries()){
      const src=base[slot];
      if(!src||!dest||dest.id===src.id||src.statsIncludeEnhancements||dest.statsIncludeEnhancements)continue;
      const item=data.items.get(dest.id);
      if(!item||item.type!==slotTypes[slot]){result.skipped++;continue;}
      if(src.enchant&&!dest.enchant){
        const e=findEnchant(data.enchants,src.enchant,item,cls);
        if(e){dest.enchant=e.effectId;result.enchants++;}else result.skipped++;
      }
      const sockets=[...(item.gemSockets||[])];
      if([5,6,7].includes(slot)&&dest.extraSockets>0)sockets.push(8);
      const gems=dest.gems||[];
      const free=sockets.map((color,i)=>({color,i})).filter(s=>!gems[s.i]);
      const pending=[],existing=gems.slice();
      for(const id of src.gems||[]){
        if(!id)continue;
        // Consume one matching copy at a time. Repeating Copy must not
        // multiply a single equipped gem across a larger replacement.
        const found=existing.indexOf(id);
        if(found!==-1){existing.splice(found,1);continue;}
        const gem=data.gems.get(id);
        if(!gem||(gem.unique&&used.has(id))||(gem.requiredProfession===7&&eyes>=3)){
          result.skipped++;continue;
        }
        const colors={2:0,3:0,4:0};addColor(colors,gem.color);
        pending.push({...gem,colors,copied:false});
      }
      // Reassign only our new gems to maximize matching sockets. For
      // example, a prismatic can move to blue so a red can take red.
      const assigned=new Map();
      function place(gem,strict,visited){
        const fits=free.filter(s=>!visited.has(s.i)&&(s.color===1)===(gem.color===1)&&
          (!strict||s.color===1||s.color===8||gem.colors[s.color]));
        const open=fits.find(s=>!assigned.has(s.i));
        if(open){assigned.set(open.i,gem);return true;}
        if(strict)for(const {i} of fits){
          if(visited.has(i))continue;
          visited.add(i);
          if(place(assigned.get(i),true,visited)){assigned.set(i,gem);return true;}
        }
        return false;
      }
      for(const strict of [true,false]){
        for(const gem of pending){
          if(gem.copied)continue;
          if((gem.unique&&used.has(gem.id))||(gem.requiredProfession===7&&eyes>=3))continue;
          if(!place(gem,strict,new Set()))continue;
          used.add(gem.id);
          result.gems++;
          if(gem.requiredProfession===7)eyes++;
          gem.copied=true;
        }
      }
      for(const [target,gem] of assigned){
        while(gems.length<=target)gems.push(0);
        gems[target]=gem.id;
      }
      result.skipped+=pending.filter(g=>!g.copied).length;
      dest.gems=gems;
    }
    return result;
  }
  return {copyUpgrades,classes,races,professions,clean,enumValue,eligibleRaces,slotTypes,equipmentIssue,
    enchantFits,findEnchant,metaActive,addColor,talentTree,hasTitansGrip,isShield,offHandWarning,presetFor,configureEncounter};
};
globalThis.GearRules=globalThis.gearRulesFactory();
