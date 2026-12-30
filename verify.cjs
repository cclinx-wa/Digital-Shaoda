// Copyright (C) 2026 caoln <cln001x@163.com>
// SPDX-License-Identifier: GPL-3.0-only
// Digital Shaoda | caoln | cln001x@163.com | d0aeda6995346533
// Offline integrity check. Never import or run game code from the directory being checked.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const hash = b => crypto.createHash('sha256').update(b).digest('hex')
const pinned = '9dcdfe4c9ca57ac2423b7618415886a179d1be0cd1fb6080cdd8b8ff5d7b55f3'
const manifest = 'RELEASE.json'
const signature = 'RELEASE.sig'
const pub = 'RELEASE-KEY.pem'

function readRegular(root, file) {
  const p = path.join(root, file)
  assert(fs.lstatSync(p).isFile() && fs.realpathSync.native(p) === p, '非普通文件或路径已跳转 ' + file)
  return fs.readFileSync(p)
}

function verify(root, expected = pinned) {
  const key = crypto.createPublicKey(readRegular(root, pub))
  const id = hash(key.export({ type: 'spki', format: 'der' }))
  assert.equal(key.asymmetricKeyType, 'ed25519')
  assert.equal(id, expected, '公钥指纹不匹配')
  const packet = readRegular(root, manifest)
  const sig = readRegular(root, signature)
  assert(sig.length === 64 && crypto.verify(null, packet, key, sig), '发行清单签名无效')
  const metadata = JSON.parse(packet)
  assert.equal(metadata.keySha256, id)
  const records = new Map(metadata.files.map(r => [r.path, r]))
  assert.equal(records.size, metadata.files.length)
  const changes = []
  function walk(dir) {
    for (const ent of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir ? dir + '/' + ent.name : ent.name
      if (rel === '.git' || rel === manifest || rel === signature) continue
      if (ent.isDirectory() && !ent.isSymbolicLink()) {
        const d = path.join(root, rel)
        assert.equal(fs.realpathSync.native(d), d)
        walk(rel)
        continue
      }
      const record = records.get(rel)
      if (!record || !ent.isFile()) {
        changes.push('新增或非普通文件 ' + rel)
        continue
      }
      const bytes = readRegular(root, rel)
      if (record.size !== bytes.length || record.sha256 !== hash(bytes)) changes.push('已改动 ' + rel)
      records.delete(rel)
    }
  }
  walk('')
  for (const file of records.keys()) changes.push('缺少 ' + file)
  if (changes.length) throw new Error(changes.join('\n'))
  return [metadata.release, metadata.files.length, id]
}

if (require.main === module) {
  try {
    const root = fs.realpathSync.native(process.argv[2] || __dirname)
    const [version, n, id] = verify(root, process.argv[3] || pinned)
    console.log('数字绍大 ' + version + ' | caoln | cln001x@163.com')
    console.log('清单签名有效，全部 ' + n + ' 份文件与发行记录一致。')
    console.log('Ed25519 SPKI SHA-256  ' + id)
  } catch (e) {
    console.error('核对未通过。' + e.message)
    process.exitCode = 1
  }
}
module.exports = { verify }
