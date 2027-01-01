import test from './test.js';
import dunkirk from './dunkirk.js';
import stalingrad from './stalingrad.js';
import midway from './midway.js';
import normandy from './normandy.js';
export const SCENES = { dunkirk, stalingrad, midway, normandy, ...(window.__WT ? { test } : {}) };
