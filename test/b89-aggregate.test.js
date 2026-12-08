import assert from "node:assert/strict";
import test from "node:test";

import { discardNodes, restoreNodes } from "../src/core/trash.js";
import { makeEnv } from "./helpers.js";

/**
 * 回收站批量操作的「一次报全」（v1.61 /〔B-89〕）：
 * 多个 id 不存在、或父节点仍被丢弃导致多个子节点不能还原时，必须一条错误列全。
 */
test("discardNodes：多个 id 不存在 ⇒ 一条错误列出全部", async () => {
  const env = await makeEnv();
  try {
    await env.compass.init();
    await env.compass.require({ title: "需求A", human_line: "做 A", surface: "做 A" });
    const tree = await env.store.readTree();
    try {
      discardNodes(tree, ["R-404", "R-405", "R-406"], new Date().toISOString());
      assert.fail("应当拒绝");
    } catch (err) {
      assert.equal(err.code, "E_TASK_NOT_FOUND");
      assert.match(err.message, /R-404、R-405、R-406/);
      assert.match(err.message, /另有 2 项问题/);
      assert.match(err.message, /下一步：/);
      assert.deepEqual(err.details?.missing, ["R-404", "R-405", "R-406"]);
      assert.equal(err.details?.violations?.length, 3);
      // 不写入任何数据：树里不应出现被丢弃的痕迹
      assert.equal(tree.root.children.length, 1);
      assert.equal(tree.root.children[0].trashedAt, undefined);
    }
  } finally {
    await env.cleanup();
  }
});

test("restoreNodes：父节点仍被丢弃 ⇒ 多个子节点一次列全，且不半还原", async () => {
  const env = await makeEnv();
  try {
    await env.compass.init();
    await env.compass.require({ title: "需求A", human_line: "做 A", surface: "做 A" });
    const parent = await env.compass.plan({ parent_id: "R-001", title: "父", human_line: "父" });
    const child1 = await env.compass.plan({ parent_id: parent.task_id, title: "子1", human_line: "子1" });
    const child2 = await env.compass.plan({ parent_id: parent.task_id, title: "子2", human_line: "子2" });

    const before = await env.store.readTree();
    discardNodes(before, [parent.task_id], new Date().toISOString());
    await env.store.writeTree(before);

    const tree = await env.store.readTree();
    try {
      restoreNodes(tree, [child1.task_id, child2.task_id]);
      assert.fail("应当拒绝");
    } catch (err) {
      assert.equal(err.code, "E_TRASH_NOT_FOUND");
      assert.match(err.message, /另有 1 项问题/);
      assert.match(err.message, /下一步：/);
      assert.equal(err.details?.blocked?.length, 2);
      // 整批不写：父节点仍然是「被丢弃」状态
      const node = tree.root.children[0].children.find((item) => item.id === parent.task_id);
      assert.ok(node.trashedAt, "父节点必须仍在回收站");
    }
  } finally {
    await env.cleanup();
  }
});

test("migrate apply：多个 item 同时非法 ⇒ 一条错误列全，且不写数据", async () => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const path = await import("node:path");
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "compass-migrate-agg-"));
  try {
    const src = path.join(root, "STATUS.md");
    await fs.writeFile(src, "# 旧板\n- 条目一\n- 条目二\n- 条目三\n", "utf8");
    const env = await makeEnv();
    try {
      await env.compass.init();
      try {
        await env.compass.migrate({
          mode: "apply",
          path: src,
          items: [
            { type: "requirement", title: "好的", human_line: "好的", ref: "L2-L2" },
            { type: "nonsense", title: "类型错", human_line: "类型错", ref: "L3-L3" },
            { type: "task", title: "缺父", human_line: "缺父", ref: "L4-L4" }
          ]
        });
        assert.fail("应当拒绝");
      } catch (err) {
        assert.match(err.message, /另有 1 项问题/);
        assert.match(err.message, /第 2 项/);
        assert.match(err.message, /第 3 项/);
        assert.match(err.message, /下一步：/);
        assert.equal(err.details?.failed_items, 2);
        assert.equal(err.details?.total_items, 3);
      }
      // 不写数据：树仍是空的
      const tree = await env.store.readTree();
      assert.equal(tree.root.children.length, 0);
    } finally {
      await env.cleanup();
    }
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});