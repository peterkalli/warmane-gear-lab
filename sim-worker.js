// Copyright 2018 The Go Authors. All rights reserved.
// Use of this source code is governed by a BSD-style
// license that can be found in the LICENSE file.

"use strict";

(() => {
	const enosys = () => {
		const err = new Error("not implemented");
		err.code = "ENOSYS";
		return err;
	};

	if (!globalThis.fs) {
		let outputBuf = "";
		globalThis.fs = {
			constants: { O_WRONLY: -1, O_RDWR: -1, O_CREAT: -1, O_TRUNC: -1, O_APPEND: -1, O_EXCL: -1 }, // unused
			writeSync(fd, buf) {
				outputBuf += decoder.decode(buf);
				const nl = outputBuf.lastIndexOf("\n");
				if (nl != -1) {
					console.log(outputBuf.substring(0, nl));
					outputBuf = outputBuf.substring(nl + 1);
				}
				return buf.length;
			},
			write(fd, buf, offset, length, position, callback) {
				if (offset !== 0 || length !== buf.length || position !== null) {
					callback(enosys());
					return;
				}
				const n = this.writeSync(fd, buf);
				callback(null, n);
			},
			chmod(path, mode, callback) { callback(enosys()); },
			chown(path, uid, gid, callback) { callback(enosys()); },
			close(fd, callback) { callback(enosys()); },
			fchmod(fd, mode, callback) { callback(enosys()); },
			fchown(fd, uid, gid, callback) { callback(enosys()); },
			fstat(fd, callback) { callback(enosys()); },
			fsync(fd, callback) { callback(null); },
			ftruncate(fd, length, callback) { callback(enosys()); },
			lchown(path, uid, gid, callback) { callback(enosys()); },
			link(path, link, callback) { callback(enosys()); },
			lstat(path, callback) { callback(enosys()); },
			mkdir(path, perm, callback) { callback(enosys()); },
			open(path, flags, mode, callback) { callback(enosys()); },
			read(fd, buffer, offset, length, position, callback) { callback(enosys()); },
			readdir(path, callback) { callback(enosys()); },
			readlink(path, callback) { callback(enosys()); },
			rename(from, to, callback) { callback(enosys()); },
			rmdir(path, callback) { callback(enosys()); },
			stat(path, callback) { callback(enosys()); },
			symlink(path, link, callback) { callback(enosys()); },
			truncate(path, length, callback) { callback(enosys()); },
			unlink(path, callback) { callback(enosys()); },
			utimes(path, atime, mtime, callback) { callback(enosys()); },
		};
	}

	if (!globalThis.process) {
		globalThis.process = {
			getuid() { return -1; },
			getgid() { return -1; },
			geteuid() { return -1; },
			getegid() { return -1; },
			getgroups() { throw enosys(); },
			pid: -1,
			ppid: -1,
			umask() { throw enosys(); },
			cwd() { throw enosys(); },
			chdir() { throw enosys(); },
		}
	}

	if (!globalThis.crypto) {
		throw new Error("globalThis.crypto is not available, polyfill required (crypto.getRandomValues only)");
	}

	if (!globalThis.performance) {
		throw new Error("globalThis.performance is not available, polyfill required (performance.now only)");
	}

	if (!globalThis.TextEncoder) {
		throw new Error("globalThis.TextEncoder is not available, polyfill required");
	}

	if (!globalThis.TextDecoder) {
		throw new Error("globalThis.TextDecoder is not available, polyfill required");
	}

	const encoder = new TextEncoder("utf-8");
	const decoder = new TextDecoder("utf-8");

	globalThis.Go = class {
		constructor() {
			this.argv = ["js"];
			this.env = {};
			this.exit = (code) => {
				if (code !== 0) {
					console.warn("exit code:", code);
				}
			};
			this._exitPromise = new Promise((resolve) => {
				this._resolveExitPromise = resolve;
			});
			this._pendingEvent = null;
			this._scheduledTimeouts = new Map();
			this._nextCallbackTimeoutID = 1;

			const setInt64 = (addr, v) => {
				this.mem.setUint32(addr + 0, v, true);
				this.mem.setUint32(addr + 4, Math.floor(v / 4294967296), true);
			}

			const setInt32 = (addr, v) => {
				this.mem.setUint32(addr + 0, v, true);
			}

			const getInt64 = (addr) => {
				const low = this.mem.getUint32(addr + 0, true);
				const high = this.mem.getInt32(addr + 4, true);
				return low + high * 4294967296;
			}

			const loadValue = (addr) => {
				const f = this.mem.getFloat64(addr, true);
				if (f === 0) {
					return undefined;
				}
				if (!isNaN(f)) {
					return f;
				}

				const id = this.mem.getUint32(addr, true);
				return this._values[id];
			}

			const storeValue = (addr, v) => {
				const nanHead = 0x7FF80000;

				if (typeof v === "number" && v !== 0) {
					if (isNaN(v)) {
						this.mem.setUint32(addr + 4, nanHead, true);
						this.mem.setUint32(addr, 0, true);
						return;
					}
					this.mem.setFloat64(addr, v, true);
					return;
				}

				if (v === undefined) {
					this.mem.setFloat64(addr, 0, true);
					return;
				}

				let id = this._ids.get(v);
				if (id === undefined) {
					id = this._idPool.pop();
					if (id === undefined) {
						id = this._values.length;
					}
					this._values[id] = v;
					this._goRefCounts[id] = 0;
					this._ids.set(v, id);
				}
				this._goRefCounts[id]++;
				let typeFlag = 0;
				switch (typeof v) {
					case "object":
						if (v !== null) {
							typeFlag = 1;
						}
						break;
					case "string":
						typeFlag = 2;
						break;
					case "symbol":
						typeFlag = 3;
						break;
					case "function":
						typeFlag = 4;
						break;
				}
				this.mem.setUint32(addr + 4, nanHead | typeFlag, true);
				this.mem.setUint32(addr, id, true);
			}

			const loadSlice = (addr) => {
				const array = getInt64(addr + 0);
				const len = getInt64(addr + 8);
				return new Uint8Array(this._inst.exports.mem.buffer, array, len);
			}

			const loadSliceOfValues = (addr) => {
				const array = getInt64(addr + 0);
				const len = getInt64(addr + 8);
				const a = new Array(len);
				for (let i = 0; i < len; i++) {
					a[i] = loadValue(array + i * 8);
				}
				return a;
			}

			const loadString = (addr) => {
				const saddr = getInt64(addr + 0);
				const len = getInt64(addr + 8);
				return decoder.decode(new DataView(this._inst.exports.mem.buffer, saddr, len));
			}

			const timeOrigin = Date.now() - performance.now();
			this.importObject = {
				_gotest: {
					add: (a, b) => a + b,
				},
				gojs: {
					// Go's SP does not change as long as no Go code is running. Some operations (e.g. calls, getters and setters)
					// may synchronously trigger a Go event handler. This makes Go code get executed in the middle of the imported
					// function. A goroutine can switch to a new stack if the current stack is too small (see morestack function).
					// This changes the SP, thus we have to update the SP used by the imported function.

					// func wasmExit(code int32)
					"runtime.wasmExit": (sp) => {
						sp >>>= 0;
						const code = this.mem.getInt32(sp + 8, true);
						this.exited = true;
						delete this._inst;
						delete this._values;
						delete this._goRefCounts;
						delete this._ids;
						delete this._idPool;
						this.exit(code);
					},

					// func wasmWrite(fd uintptr, p unsafe.Pointer, n int32)
					"runtime.wasmWrite": (sp) => {
						sp >>>= 0;
						const fd = getInt64(sp + 8);
						const p = getInt64(sp + 16);
						const n = this.mem.getInt32(sp + 24, true);
						fs.writeSync(fd, new Uint8Array(this._inst.exports.mem.buffer, p, n));
					},

					// func resetMemoryDataView()
					"runtime.resetMemoryDataView": (sp) => {
						sp >>>= 0;
						this.mem = new DataView(this._inst.exports.mem.buffer);
					},

					// func nanotime1() int64
					"runtime.nanotime1": (sp) => {
						sp >>>= 0;
						setInt64(sp + 8, (timeOrigin + performance.now()) * 1000000);
					},

					// func walltime() (sec int64, nsec int32)
					"runtime.walltime": (sp) => {
						sp >>>= 0;
						const msec = (new Date).getTime();
						setInt64(sp + 8, msec / 1000);
						this.mem.setInt32(sp + 16, (msec % 1000) * 1000000, true);
					},

					// func scheduleTimeoutEvent(delay int64) int32
					"runtime.scheduleTimeoutEvent": (sp) => {
						sp >>>= 0;
						const id = this._nextCallbackTimeoutID;
						this._nextCallbackTimeoutID++;
						this._scheduledTimeouts.set(id, setTimeout(
							() => {
								this._resume();
								while (this._scheduledTimeouts.has(id)) {
									// for some reason Go failed to register the timeout event, log and try again
									// (temporary workaround for https://github.com/golang/go/issues/28975)
									console.warn("scheduleTimeoutEvent: missed timeout event");
									this._resume();
								}
							},
							getInt64(sp + 8),
						));
						this.mem.setInt32(sp + 16, id, true);
					},

					// func clearTimeoutEvent(id int32)
					"runtime.clearTimeoutEvent": (sp) => {
						sp >>>= 0;
						const id = this.mem.getInt32(sp + 8, true);
						clearTimeout(this._scheduledTimeouts.get(id));
						this._scheduledTimeouts.delete(id);
					},

					// func getRandomData(r []byte)
					"runtime.getRandomData": (sp) => {
						sp >>>= 0;
						crypto.getRandomValues(loadSlice(sp + 8));
					},

					// func finalizeRef(v ref)
					"syscall/js.finalizeRef": (sp) => {
						sp >>>= 0;
						const id = this.mem.getUint32(sp + 8, true);
						this._goRefCounts[id]--;
						if (this._goRefCounts[id] === 0) {
							const v = this._values[id];
							this._values[id] = null;
							this._ids.delete(v);
							this._idPool.push(id);
						}
					},

					// func stringVal(value string) ref
					"syscall/js.stringVal": (sp) => {
						sp >>>= 0;
						storeValue(sp + 24, loadString(sp + 8));
					},

					// func valueGet(v ref, p string) ref
					"syscall/js.valueGet": (sp) => {
						sp >>>= 0;
						const result = Reflect.get(loadValue(sp + 8), loadString(sp + 16));
						sp = this._inst.exports.getsp() >>> 0; // see comment above
						storeValue(sp + 32, result);
					},

					// func valueSet(v ref, p string, x ref)
					"syscall/js.valueSet": (sp) => {
						sp >>>= 0;
						Reflect.set(loadValue(sp + 8), loadString(sp + 16), loadValue(sp + 32));
					},

					// func valueDelete(v ref, p string)
					"syscall/js.valueDelete": (sp) => {
						sp >>>= 0;
						Reflect.deleteProperty(loadValue(sp + 8), loadString(sp + 16));
					},

					// func valueIndex(v ref, i int) ref
					"syscall/js.valueIndex": (sp) => {
						sp >>>= 0;
						storeValue(sp + 24, Reflect.get(loadValue(sp + 8), getInt64(sp + 16)));
					},

					// valueSetIndex(v ref, i int, x ref)
					"syscall/js.valueSetIndex": (sp) => {
						sp >>>= 0;
						Reflect.set(loadValue(sp + 8), getInt64(sp + 16), loadValue(sp + 24));
					},

					// func valueCall(v ref, m string, args []ref) (ref, bool)
					"syscall/js.valueCall": (sp) => {
						sp >>>= 0;
						try {
							const v = loadValue(sp + 8);
							const m = Reflect.get(v, loadString(sp + 16));
							const args = loadSliceOfValues(sp + 32);
							const result = Reflect.apply(m, v, args);
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 56, result);
							this.mem.setUint8(sp + 64, 1);
						} catch (err) {
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 56, err);
							this.mem.setUint8(sp + 64, 0);
						}
					},

					// func valueInvoke(v ref, args []ref) (ref, bool)
					"syscall/js.valueInvoke": (sp) => {
						sp >>>= 0;
						try {
							const v = loadValue(sp + 8);
							const args = loadSliceOfValues(sp + 16);
							const result = Reflect.apply(v, undefined, args);
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 40, result);
							this.mem.setUint8(sp + 48, 1);
						} catch (err) {
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 40, err);
							this.mem.setUint8(sp + 48, 0);
						}
					},

					// func valueNew(v ref, args []ref) (ref, bool)
					"syscall/js.valueNew": (sp) => {
						sp >>>= 0;
						try {
							const v = loadValue(sp + 8);
							const args = loadSliceOfValues(sp + 16);
							const result = Reflect.construct(v, args);
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 40, result);
							this.mem.setUint8(sp + 48, 1);
						} catch (err) {
							sp = this._inst.exports.getsp() >>> 0; // see comment above
							storeValue(sp + 40, err);
							this.mem.setUint8(sp + 48, 0);
						}
					},

					// func valueLength(v ref) int
					"syscall/js.valueLength": (sp) => {
						sp >>>= 0;
						setInt64(sp + 16, parseInt(loadValue(sp + 8).length));
					},

					// valuePrepareString(v ref) (ref, int)
					"syscall/js.valuePrepareString": (sp) => {
						sp >>>= 0;
						const str = encoder.encode(String(loadValue(sp + 8)));
						storeValue(sp + 16, str);
						setInt64(sp + 24, str.length);
					},

					// valueLoadString(v ref, b []byte)
					"syscall/js.valueLoadString": (sp) => {
						sp >>>= 0;
						const str = loadValue(sp + 8);
						loadSlice(sp + 16).set(str);
					},

					// func valueInstanceOf(v ref, t ref) bool
					"syscall/js.valueInstanceOf": (sp) => {
						sp >>>= 0;
						this.mem.setUint8(sp + 24, (loadValue(sp + 8) instanceof loadValue(sp + 16)) ? 1 : 0);
					},

					// func copyBytesToGo(dst []byte, src ref) (int, bool)
					"syscall/js.copyBytesToGo": (sp) => {
						sp >>>= 0;
						const dst = loadSlice(sp + 8);
						const src = loadValue(sp + 32);
						if (!(src instanceof Uint8Array || src instanceof Uint8ClampedArray)) {
							this.mem.setUint8(sp + 48, 0);
							return;
						}
						const toCopy = src.subarray(0, dst.length);
						dst.set(toCopy);
						setInt64(sp + 40, toCopy.length);
						this.mem.setUint8(sp + 48, 1);
					},

					// func copyBytesToJS(dst ref, src []byte) (int, bool)
					"syscall/js.copyBytesToJS": (sp) => {
						sp >>>= 0;
						const dst = loadValue(sp + 8);
						const src = loadSlice(sp + 16);
						if (!(dst instanceof Uint8Array || dst instanceof Uint8ClampedArray)) {
							this.mem.setUint8(sp + 48, 0);
							return;
						}
						const toCopy = src.subarray(0, dst.length);
						dst.set(toCopy);
						setInt64(sp + 40, toCopy.length);
						this.mem.setUint8(sp + 48, 1);
					},

					"debug": (value) => {
						console.log(value);
					},
				}
			};
		}

		async run(instance) {
			if (!(instance instanceof WebAssembly.Instance)) {
				throw new Error("Go.run: WebAssembly.Instance expected");
			}
			this._inst = instance;
			this.mem = new DataView(this._inst.exports.mem.buffer);
			this._values = [ // JS values that Go currently has references to, indexed by reference id
				NaN,
				0,
				null,
				true,
				false,
				globalThis,
				this,
			];
			this._goRefCounts = new Array(this._values.length).fill(Infinity); // number of references that Go has to a JS value, indexed by reference id
			this._ids = new Map([ // mapping from JS values to reference ids
				[0, 1],
				[null, 2],
				[true, 3],
				[false, 4],
				[globalThis, 5],
				[this, 6],
			]);
			this._idPool = [];   // unused ids that have been garbage collected
			this.exited = false; // whether the Go program has exited

			// Pass command line arguments and environment variables to WebAssembly by writing them to the linear memory.
			let offset = 4096;

			const strPtr = (str) => {
				const ptr = offset;
				const bytes = encoder.encode(str + "\0");
				new Uint8Array(this.mem.buffer, offset, bytes.length).set(bytes);
				offset += bytes.length;
				if (offset % 8 !== 0) {
					offset += 8 - (offset % 8);
				}
				return ptr;
			};

			const argc = this.argv.length;

			const argvPtrs = [];
			this.argv.forEach((arg) => {
				argvPtrs.push(strPtr(arg));
			});
			argvPtrs.push(0);

			const keys = Object.keys(this.env).sort();
			keys.forEach((key) => {
				argvPtrs.push(strPtr(`${key}=${this.env[key]}`));
			});
			argvPtrs.push(0);

			const argv = offset;
			argvPtrs.forEach((ptr) => {
				this.mem.setUint32(offset, ptr, true);
				this.mem.setUint32(offset + 4, 0, true);
				offset += 8;
			});

			// The linker guarantees global data starts from at least wasmMinDataAddr.
			// Keep in sync with cmd/link/internal/ld/data.go:wasmMinDataAddr.
			const wasmMinDataAddr = 4096 + 8192;
			if (offset >= wasmMinDataAddr) {
				throw new Error("total length of command line and environment variables exceeds limit");
			}

			this._inst.exports.run(argc, argv);
			if (this.exited) {
				this._resolveExitPromise();
			}
			await this._exitPromise;
		}

		_resume() {
			if (this.exited) {
				throw new Error("Go program has already exited");
			}
			this._inst.exports.resume();
			if (this.exited) {
				this._resolveExitPromise();
			}
		}

		_makeFuncWrapper(id) {
			const go = this;
			return function () {
				const event = { id: id, this: this, args: arguments };
				go._pendingEvent = event;
				go._resume();
				return event.result;
			};
		}
	}
})();

/* Gear Lab adapter. Upstream Go runtime retained above. Source:
   https://github.com/Poli93/poli93.github.io/blob/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk/sim_worker.js
   See licenses/GO-LICENSE.txt and licenses/WOWSIMS-LICENSE.txt. */
const ENGINE_URL='https://raw.githubusercontent.com/Poli93/poli93.github.io/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk/lib.wasm';
const ENGINE_SHA='593dc977634b7eef5112cabf462e8f07f4110de5';
const BUILD="simdb-4";
let ready=false;
const fail=e=>postMessage({kind:'error',message:String(e?.message||e)});
globalThis.wasmready=()=>{if(typeof globalThis.raidSimJson!=='function'){fail('This engine does not expose raidSimJson');return;}ready=true;postMessage({kind:'ready',build:BUILD});};
async function boot(){
  postMessage({kind:'status',message:'Downloading pinned Poli93 engine (about 23 MB)…'});
  const response=await fetch(ENGINE_URL,{credentials:'omit',cache:'force-cache'});
  if(!response.ok)throw Error('Simulator download HTTP '+response.status);
  const bytes=new Uint8Array(await response.arrayBuffer());
  const header=new TextEncoder().encode('blob '+bytes.length+'\0');
  const verify=new Uint8Array(header.length+bytes.length);
  verify.set(header);verify.set(bytes,header.length);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',verify))).map(x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==ENGINE_SHA)throw Error('Simulator integrity check failed');
  postMessage({kind:'status',message:'Starting WebAssembly engine…'});
  const go=new Go();
  const result=await WebAssembly.instantiate(bytes,go.importObject);
  await go.run(result.instance);
  throw Error('Simulator runtime exited');
}

/* WASM builds do not embed the UI item database. Supply the selected gear
   definitions via Player.database, using the same pinned upstream revision. */
const DB_ROOT='https://raw.githubusercontent.com/Poli93/poli93.github.io/a0d6d66aea7e7110b4a8c291b6da336808765a6c/wotlk/assets/database/';
const DB_HASHES={'db.json':'8a0d2f314e34ca49dbba0056725886ccdeefda21','leftover_db.json':'d9be6198dd11f218862ba0cba244146287c23f7e'};
const dbPromises=new Map();
function indexSimDatabase(db){
  const index=(rows,key)=>{if(!Array.isArray(rows))throw Error('Invalid simulator database: '+key);const m=new Map();for(const row of rows){const id=Number(row[key]);if(Number.isSafeInteger(id)&&id>0&&!m.has(id))m.set(id,row);}return m;};
  return {items:index(db.items,'id'),gems:index(db.gems,'id'),enchants:index(db.enchants,'effectId')};
}
function buildSimDatabase(equipment,indexes){
  const sets={items:new Set(),gems:new Set(),enchants:new Set()};
  const add=(kind,value)=>{if(value==null||value===0)return;if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid '+kind+' ID: '+value);sets[kind].add(value);};
  if(!Array.isArray(equipment?.items))throw Error('Missing simulation equipment.');
  for(const item of equipment.items){if(!item?.id)continue;add('items',item.id);add('enchants',item.enchant);for(const gem of item.gems||[])add('gems',gem);}
  const fields={items:['id','name','type','armorType','weaponType','handType','rangedWeaponType','stats','gemSockets','socketBonus','weaponDamageMin','weaponDamageMax','weaponSpeed','setName'],gems:['id','name','color','stats'],enchants:['effectId','stats']};
  const database={items:[],gems:[],enchants:[]},missing=[];
  for(const kind of Object.keys(sets)){for(const id of sets[kind]){const row=indexes.map(index=>index[kind].get(id)).find(Boolean);if(!row){missing.push(kind+' '+id);continue;}if(!Array.isArray(row.stats)||!row.stats.every(Number.isFinite)||kind==='items'&&!row.type){throw Error('Invalid upstream '+kind+' definition: '+id);}database[kind].push(Object.fromEntries(fields[kind].filter(k=>row[k]!==undefined).map(k=>[k,row[k]])));}}
  return {database,missing};
}
async function loadSimDatabase(name){
  if(!dbPromises.has(name))dbPromises.set(name,(async()=>{
    postMessage({kind:'status',message:'Loading simulator '+name+'…'});
    const response=await fetch(DB_ROOT+name,{credentials:'omit',cache:'force-cache'});
    if(!response.ok)throw Error('Simulator database download HTTP '+response.status+' ('+name+')');
    const bytes=new Uint8Array(await response.arrayBuffer());
    const header=new TextEncoder().encode('blob '+bytes.length+'\0');
    const verify=new Uint8Array(header.length+bytes.length);
    verify.set(header);verify.set(bytes,header.length);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',verify))).map(x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==DB_HASHES[name])throw Error('Simulator database integrity check failed ('+name+')');
    return indexSimDatabase(JSON.parse(new TextDecoder().decode(bytes)));
  })());
  return dbPromises.get(name);
}
function validateEquipment(player,indexes){
  const lookup=(kind,id)=>indexes.map(db=>db[kind].get(id)).find(Boolean);
  const items=player.equipment.items,seen=new Set(),gems=new Set();
  const types=[1,2,3,4,5,6,7,8,9,10,11,11,12,12,13,13,14];
  for(const [slot,item] of items.entries()){
    if(!item?.id)continue;
    const def=lookup('items',item.id);
    if(def.type!==types[slot]||slot===14&&def.handType===3||slot===15&&def.handType===1)
      throw Error(def.name+' does not fit equipment slot '+(slot+1));
    if(def.classAllowlist?.length&&!def.classAllowlist.includes(player.class))
      throw Error(def.name+' is restricted to another class.');
    if(def.unique&&seen.has(item.id))throw Error(def.name+' is unique-equipped.');
    seen.add(item.id);
    for(const [i,id] of (item.gems||[]).entries()){
      if(!id)continue;
      const gem=lookup('gems',id);
      if(gem.unique&&gems.has(id))throw Error(gem.name+' is unique-equipped.');
      gems.add(id);
      const natural=def.gemSockets||[];
      const extra=slot===7||([5,6].includes(slot)&&[player.profession1,player.profession2].includes(2));
      if(i>=natural.length+Number(extra)||(natural[i]===1)!==(gem.color===1))
        throw Error(gem.name+' does not fit '+def.name+'. Check sockets and Blacksmithing.');
    }
  }
}
async function attachSimDatabase(request){
  const player=request?.raid?.parties?.[0]?.players?.[0];
  if(!player)throw Error('Missing simulation player.');
  const main=await loadSimDatabase('db.json');
  const indexes=[main];
  // Some exports use an enchant scroll or spell ID instead of the effect ID.
  for(const item of player.equipment.items){
    if(!item?.enchant||main.enchants.has(item.enchant))continue;
    const matches=[...main.enchants.values()].filter(e=>e.itemId===item.enchant||e.spellId===item.enchant);
    const type=main.items.get(item.id)?.type;
    const compatible=matches.filter(e=>e.type===type||e.extraTypes?.includes(type));
    if(compatible.length===1)item.enchant=compatible[0].effectId;
  }
  let resolved=buildSimDatabase(player.equipment,indexes);
  if(resolved.missing.length){
    const leftovers=await loadSimDatabase('leftover_db.json');
    indexes.push(leftovers);resolved=buildSimDatabase(player.equipment,indexes);
  }
  if(resolved.missing.length)throw Error('Combat simulation cannot run: missing upstream definitions for '+resolved.missing.join(', ')+'. No gear was removed. Use an item supported by this engine.');
  validateEquipment(player,indexes);
  player.database=resolved.database;
  postMessage({kind:'status',message:'Verified '+resolved.database.items.length+' items, '+resolved.database.gems.length+' gems and '+resolved.database.enchants.length+' enchants for '+BUILD+'.'});
}

self.onmessage=async e=>{if(e.data?.kind!=='run')return;if(!ready){fail('Engine not ready');return;}try{
  await attachSimDatabase(e.data.request);
  postMessage({kind:'status',message:'Simulating '+(e.data.id==='a'||e.data.id==='0'?'Equipped':'Alternative')+' gear · '+e.data.request.simOptions.iterations+' iterations…'});
  const result=globalThis.raidSimJson(JSON.stringify(e.data.request));
  if(typeof result!=='string')throw Error('Simulator rejected request JSON');
  const parsed=JSON.parse(result);
  if(parsed.errorResult||parsed.error_result){const message=String(parsed.errorResult||parsed.error_result);console.error(message);throw Error('Engine '+BUILD+' (database: '+e.data.request.raid.parties[0].players[0].database.items.length+' items): '+message.split(/\nStack Trace:/i)[0].trim());}
  const metrics=(parsed.raidMetrics||parsed.raid_metrics);
  const unit=metrics?.parties?.[0]?.players?.[0]?.dps;
  if(!unit||!Number.isFinite(unit.avg)||unit.avg<=0)throw Error('No positive player DPS returned; check rotation and encounter');
  postMessage({kind:'result',id:e.data.id,metrics:{values:unit.allValues??unit.all_values,avg:unit.avg,stdev:unit.stdev,min:unit.min,max:unit.max}});
}catch(error){fail(error);}};
boot().catch(fail);
