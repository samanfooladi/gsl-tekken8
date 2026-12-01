/**
 * sceneManager.js — a tiny registry of "WebGL objects".
 *
 * Sections don't touch the Three.js scene directly. They hand the manager an
 * object that follows this small contract:
 *
 *   {
 *     object3d: THREE.Object3D,        // what gets added to the scene
 *     update?(frame): void,            // every frame, after DOM sync
 *     resize?(viewport): void,         // on add, and on every window resize
 *     dispose?(): void,                // free GPU memory (geometry/material/texture)
 *   }
 *
 * WHY a contract instead of raw scene.add():
 *  - Lifecycle is guaranteed: resize() is called once on add, so objects are
 *    never rendered at the wrong size for a frame.
 *  - Cleanup is uniform: remove() both detaches AND disposes. Forgetting to
 *    dispose is the #1 source of GPU memory leaks in Three.js apps, because
 *    removing a mesh from the scene does NOT free its buffers or textures.
 */

export function createSceneManager(scene, viewport) {
  /** @type {Set<{object3d:any, update?:Function, resize?:Function, dispose?:Function}>} */
  const objects = new Set();

  return {
    add(obj) {
      objects.add(obj);
      if (obj.object3d) scene.add(obj.object3d);
      obj.resize?.(viewport);
      return obj;
    },

    remove(obj) {
      if (!objects.has(obj)) return;
      objects.delete(obj);
      if (obj.object3d) scene.remove(obj.object3d);
      obj.dispose?.();
    },

    /** @param {{time:number, dt:number, viewport:object}} frame */
    update(frame) {
      for (const obj of objects) obj.update?.(frame);
    },

    resize() {
      for (const obj of objects) obj.resize?.(viewport);
    },

    clear() {
      for (const obj of [...objects]) this.remove(obj);
    },
  };
}
