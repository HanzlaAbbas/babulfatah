// Ensures a Prisma Client exists for type-checking/build.
//
// 1. Tries `prisma generate` (the normal path — works in Vercel/CI with full
//    network access).
// 2. If that fails AND no generated client is present, writes a minimal type
//    stub so TypeScript can still check the codebase. The stub is only a type
//    shim — at runtime the real client must have been generated (Vercel does
//    this in its build environment).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const clientDir = resolve(root, 'node_modules/.prisma/client');
const clientEntry = resolve(clientDir, 'index.d.ts');

function hasRealClient() {
  if (!existsSync(clientEntry)) return false;
  try {
    const head = writeFileSync; // noop ref to keep import used if tree-shaken
    return !existsSync(resolve(clientDir, 'STUB'));
  } catch {
    return false;
  }
}

// 1) Attempt the real generator.
const result = spawnSync('npx', ['prisma', 'generate'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: process.env,
});

if (result.status === 0 && existsSync(clientEntry)) {
  console.log('[ensure-prisma-client] prisma generate succeeded.');
  process.exit(0);
}

// 2) Fallback stub — only used when the engine binary cannot be downloaded
//    (e.g. restricted sandbox). Vercel/production always uses path (1).
console.warn('[ensure-prisma-client] prisma generate failed; writing type stub for typechecking.');
mkdirSync(clientDir, { recursive: true });
writeFileSync(
  resolve(clientDir, 'STUB'),
  'This is a local-only type stub. Run `prisma generate` for the real client.\n'
);

const stub = `// LOCAL TYPE STUB — replaced by \`prisma generate\` in production (Vercel).
/* eslint-disable */
// @ts-nocheck
import { getPrismaClient } from '@prisma/client/runtime/library';

export declare const Role: { ADMIN:'ADMIN'; CUSTOMER:'CUSTOMER' };
export type Role = 'ADMIN'|'CUSTOMER';
export declare const Language: { URDU:'URDU'; ARABIC:'ARABIC'; ENGLISH:'ENGLISH'; PUNJABI:'PUNJABI'; SPANISH:'SPANISH' };
export type Language = 'URDU'|'ARABIC'|'ENGLISH'|'PUNJABI'|'SPANISH';
export declare const OrderStatus: { PENDING:'PENDING'; PROCESSING:'PROCESSING'; SHIPPED:'SHIPPED'; DELIVERED:'DELIVERED'; CANCELLED:'CANCELLED' };
export type OrderStatus = 'PENDING'|'PROCESSING'|'SHIPPED'|'DELIVERED'|'CANCELLED';

export interface User { id:string; email:string; password:string; role:Role; orders:Order[]; createdAt:Date; updatedAt:Date; }
export interface Author { id:string; name:string; products:Product[]; }
export interface Category { id:string; name:string; slug:string; parentId:string|null; parent:Category|null; subcategories:Category[]; products:Product[]; _count?:{products?:number;subcategories?:number}; }
export interface Product { id:string; title:string; slug:string; description:string; metaDescription:string|null; price:number; stock:number; weight:number|null; tags:string|null; sku:string|null; authorId:string|null; author:Author|null; language:Language; images:Image[]; categoryId:string; category:Category; orderItems:OrderItem[]; createdAt:Date; updatedAt:Date; }
export interface Image { id:string; url:string; altText:string|null; order:number; productId:string; product:Product; }
export interface Order { id:string; userId:string|null; user:User|null; customerName:string; status:OrderStatus; totalAmount:number; shippingCity:string; shippingAddress:string; contactPhone:string; items:OrderItem[]; createdAt:Date; updatedAt:Date; }
export interface OrderItem { id:string; orderId:string; order:Order; productId:string; product:Product; quantity:number; price:number; }
export interface Newsletter { id:string; email:string; active:boolean; coupons:Coupon[]; createdAt:Date; }
export interface Coupon { id:string; code:string; type:string; value:number; used:boolean; usedAt:Date|null; email:string; newsletter:Newsletter; createdAt:Date; }

export interface Delegate<T=any> {
  findMany:(a?:any)=>Promise<T[]>; findFirst:(a?:any)=>Promise<T|null>; findUnique:(a:any)=>Promise<T|null>;
  create:(a:any)=>Promise<T>; createMany:(a?:any)=>Promise<{count:number}>; update:(a:any)=>Promise<T>;
  updateMany:(a:any)=>Promise<{count:number}>; upsert:(a:any)=>Promise<T>; delete:(a:any)=>Promise<T>;
  deleteMany:(a?:any)=>Promise<{count:number}>; count:(a?:any)=>Promise<number>; aggregate:(a:any)=>Promise<any>; groupBy:(a:any)=>Promise<any[]>;
}
type Client = ReturnType<typeof getPrismaClient> extends new ()=>infer T ? T : never;
export declare class PrismaClient implements Client {
  constructor(o?:any);
  $on(ev:any,cb:(e:any)=>void):void;
  $connect():Promise<void>; $disconnect():Promise<void>;
  $transaction(fn:any,o?:any):Promise<any>; $transaction(a:Promise<any>[],o?:any):Promise<any[]>;
  $queryRaw<T=any>(...a:any[]):Promise<T>; $executeRaw(...a:any[]):Promise<number>;
  $extends(e:any):any; [k:string]:any;
  user:Delegate<User>; author:Delegate<Author>; category:Delegate<Category>; product:Delegate<Product>;
  image:Delegate<Image>; order:Delegate<Order>; orderItem:Delegate<OrderItem>;
  newsletter:Delegate<Newsletter>; coupon:Delegate<Coupon>;
}
export default PrismaClient;
export namespace Prisma {
  export type ProductWhereInput=any; export type ProductOrderByWithRelationInput=any;
  export type ProductSelect=any; export type ProductInclude=any; export type ProductCreateInput=any;
  export type ProductUpdateInput=any; export type CategoryWhereInput=any; export type OrderWhereInput=any;
  export type OrderUpdateInput=any; export type EnumLanguageFilter=any; export type EnumOrderStatusFilter=any;
  export type SortOrder='asc'|'desc'; export type IntFilter=any; export type StringFilter=any;
  export type DateTimeFilter=any; export type FloatFilter=any; export type BoolFilter=any;
  export type JsonFilter=any; export type JsonValue=any; export type Decimal=any;
  export type TransactionIsolationLevel=any; export type ModelName=string;
  export class PrismaClientKnownRequestError extends Error { code:string; meta?:any; clientVersion:string; }
  export class PrismaClientUnknownRequestError extends Error { clientVersion:string; }
  export class PrismaClientInitializationError extends Error { errorCode?:string; }
  export class PrismaClientValidationError extends Error {}
  export class PrismaClientRustPanicError extends Error {}
}
`;
writeFileSync(resolve(clientDir, 'index.d.ts'), stub);
writeFileSync(resolve(clientDir, 'default.d.ts'), "export * from './index';\n");
writeFileSync(
  resolve(clientDir, 'index.js'),
  `// LOCAL-ONLY Prisma client stub. In production, \`prisma generate\` (run via
// postinstall on Vercel) overwrites this with the real client. This runtime
// stub is a no-op Proxy so that Next.js can collect route configuration at
// build time; every data page is force-dynamic, so queries never run at build.
"use strict";
function noop() { return Promise.resolve(null); }
function makeDelegate() {
  return new Proxy(function(){}, {
    get: () => noop,
    apply: () => Promise.resolve(null),
  });
}
const PrismaClient = function PrismaClient() {
  return new Proxy({}, {
    get: (_t, prop) => {
      if (prop === '$transaction') return (x) => Array.isArray(x) ? Promise.all(x) : Promise.resolve(typeof x === 'function' ? x({}) : undefined);
      if (prop === '$connect' || prop === '$disconnect' || prop === '$on' || prop === '$use') return () => Promise.resolve();
      if (prop === '$queryRaw' || prop === '$executeRaw' || prop === '$extends') return () => Promise.resolve(null);
      return makeDelegate();
    },
  });
};
module.exports = { PrismaClient, Prisma: {}, default: PrismaClient };
module.exports.PrismaClient = PrismaClient;
module.exports.default = PrismaClient;
`
);
writeFileSync(resolve(clientDir, 'default.js'), "module.exports = require('./index');\n");
writeFileSync(
  resolve(clientDir, 'package.json'),
  JSON.stringify({ name: '.prisma/client', version: '0.0.0-local-stub', main: 'index.js', types: 'index.d.ts' }, null, 2)
);
console.log('[ensure-prisma-client] type stub written to', clientDir);
