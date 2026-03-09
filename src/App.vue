<template>
  <v-app>
    <v-app-bar :elevation="2">
      <v-app-bar-title>Application Bar</v-app-bar-title>
      <v-spacer></v-spacer>
      <v-btn icon @click="print" style="margin-right: 10px;">
        <v-icon icon="mdi-printer" />
      </v-btn>
    </v-app-bar>
    <v-main id="main">
      <div class="canvas-container">
        <div ref="previewCanvas"></div>
      </div>
      <div class="sidebar">
        <div>
          <h2 style="text-align: center; background-color: aliceblue;">Glue UP Preview</h2>
          <v-divider></v-divider>
          <div class="preview">
            <div ref="twoCanvas" class="canvas"></div>
          </div>
        </div>
        <v-divider></v-divider>
        <div class="tree">
          <h2 style="text-align: center; background-color: aliceblue;">Composants</h2>
          <v-divider></v-divider>
          <v-toolbar>
            <v-spacer></v-spacer>
            <v-btn :disabled="!(!selectedItem || selectedItem.isRectangle)" icon @click="addItem">
              <v-icon icon="mdi-shape-rectangle-plus" />
            </v-btn>
            <v-btn icon :disabled="!selectedItem" @click="removeItem">
              <v-icon icon="mdi-trash-can-outline" />
            </v-btn>
            <v-btn icon v-if="selectedItem && selectedItem.isRectangle">
              <v-icon icon="mdi-box-cutter" />
              <v-menu activator="parent">
                <v-list>
                  <v-list-item title="Cut Top-Right-Bottom-Left"
                    @click="splitSelectedElementTopRightBottomLeft"></v-list-item>
                  <v-list-item title="Cut Top-Left-Bottom-Right"
                    @click="splitSelectedElementTopLeftBottomRight"></v-list-item>
                </v-list>
              </v-menu>
            </v-btn>
            <v-btn v-else icon :disabled="!selectedItem" @click="splitTriangle">
              <v-icon icon="mdi-box-cutter" />
            </v-btn>
          </v-toolbar>
          <v-treeview v-model:selected="selectedItemIds" :items="items" selectable select-strategy="single-independent"
            item-value="id">
            <template v-slot:append="{ item }">
              <v-icon v-if="item.isRectangle" icon="mdi-rectangle-outline"></v-icon>
              <v-icon v-else icon="mdi-triangle-outline"></v-icon>
            </template>
          </v-treeview>
        </div>
        <v-divider></v-divider>
        <div class="params">
          <h2 v-if="!selectedItemIds || selectedItemIds.length == 0"
            style="text-align: center; background-color: aliceblue;">
            Board parameters</h2>
          <h2 v-else style="text-align: center; background-color: aliceblue;">{{ selectedItem.title }} parameters</h2>
          <v-divider></v-divider>
          <v-row v-if="selectedItemIds && selectedItemIds.length > 0">
            <v-col cols="12">
              <v-text-field :model-value="selectedItem.id" label="Id" outlined
                @update:model-value="onIdChange"></v-text-field>
            </v-col>
          </v-row>
          <v-row v-if="selectedItemIds && selectedItemIds.length > 0">
            <v-col cols="12" sm="6">
              <v-select :model-value="selectedItem.wood" label="Wood" :items="Object.keys(woodTypes)"
                @update:model-value="onWoodChange"></v-select>
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model="selectedItem.size" label="Size" outlined
                @update:model-value="render"></v-text-field>
            </v-col>
          </v-row>
          <v-row v-else>
            <v-col>
              <v-row>
                <v-checkbox v-model="boardParams.grid" label="Grid" @update:model-value="render"></v-checkbox>
              </v-row>
              <v-row>
                <v-checkbox v-model="boardParams.fliph" label="Flip Horizontally"
                  @update:model-value="render"></v-checkbox>
                <v-text-field v-model="boardParams.fliphEvery" label="Every" outlined
                  @update:model-value="render"></v-text-field>
              </v-row>
              <v-row>
                <v-checkbox v-model="boardParams.flipv" label="Flip Vertically"
                  @update:model-value="render"></v-checkbox>
                <v-text-field v-model="boardParams.flipvEvery" label="Every" outlined
                  @update:model-value="render"></v-text-field>
              </v-row>
            </v-col>
          </v-row>
        </div>
      </div>
    </v-main>
  </v-app>
</template>

<script>
import Two from "two.js";
import html2canvas from "html2canvas";
import { Item, Wood } from "./models/item";
import { genPdfObject } from "./print";

export default {
  name: "App",
  data() {
    return {
      canvas: null,
      selectedItemIds: [],
      items: [new Item(1, true), new Item(2, true)],
      woodTypes: Wood,
      boardParams: {
        grid: true,
        fliph: false,
        fliphEvery: 2,
        flipv: false,
        flipvEvery: 2,
      }
    }
  },
  mounted() {
    this.preview = new Two({ width: 600, height: 600 }).appendTo(this.$refs.previewCanvas);
    this.canvas = new Two({ width: 600, height: 100 }).appendTo(this.$refs.twoCanvas);
    this.render();
  },
  computed: {
    selectedItem() {
      return this.getItemById(this.selectedItemIds[0]);
    }
  },
  methods: {
    render() {
      this.canvas.clear();
      function drawFlexTree(canvas, tree, boardParams, parentWidth, parentHeight, parentX = 0, parentY = 0, flexDirection = 'row') {
        // Create the rectangle
        const rect = canvas.makeRectangle(parentX + parentWidth / 2, parentY + parentHeight / 2, parentWidth, parentHeight);
        rect.fill = tree.getColor() || 'rgba(0, 150, 255, 0.5)'; // Default color
        if (!boardParams.grid) rect.stroke = null;

        // Position children if any
        if (tree.children && tree.children.length > 0) {
          let offsetX = 0, offsetY = 0;

          // Simulate `flex-direction: row` or `column` (default is row here)
          const isRow = flexDirection !== 'column';
          const totalFlex = tree.children.reduce((sum, child) => sum + (Number(child.size) || 1), 0);
          for (const child of tree.children) {
            const childFlexRatio = (child.size || 1) / totalFlex;
            if (child.isRectangle) {
              if (isRow) {
                drawFlexTree(
                  canvas,
                  child,
                  boardParams,
                  parentWidth * childFlexRatio,
                  parentHeight,
                  parentX + offsetX,
                  parentY,
                  flexDirection = 'row' ? 'column' : 'row',
                );
                offsetX += parentWidth * childFlexRatio;
              } else {
                drawFlexTree(
                  canvas,
                  child,
                  boardParams,
                  parentWidth,
                  parentHeight * childFlexRatio,
                  parentX,
                  parentY + offsetY,
                  flexDirection = 'row' ? 'column' : 'row',
                );
                offsetY += parentHeight * childFlexRatio;
              }
            } else {
              drawTriangleFromRectangleParent(
                canvas,
                child,
                boardParams,
                getAbsoluteVertices(rect.vertices, rect.translation.x, rect.translation.y),
                tree.triangleCutFlip
              );
            }
          }
        }
      }
      function drawTriangleFromRectangleParent(canvas, tree, boardParams, vertices, flip) {
        const triangleVertices = [];
        if (flip) {
          triangleVertices.push(vertices[3]);
          triangleVertices.push(vertices[1]);
          if (tree.triangleCutSide === 0) {
            triangleVertices.push(vertices[0]);
          } else {
            triangleVertices.push(vertices[2]);
          }
        } else {
          triangleVertices.push(vertices[0]);
          triangleVertices.push(vertices[2]);
          if (tree.triangleCutSide === 0) {
            triangleVertices.push(vertices[3]);
          } else {
            triangleVertices.push(vertices[1]);
          }
        }

        const triangle = canvas.makePath(triangleVertices, true);
        triangle.fill = tree.getColor() || 'rgba(0, 150, 255, 0.5)';
        if (!boardParams.grid) triangle.stroke = null;

        // Position children if any
        if (tree.children && tree.children.length > 0) {
          for (const child of tree.children) {
            drawTriangleFromTriangleParent(canvas, child, boardParams, getAbsoluteVertices(triangle.vertices, triangle.translation.x, triangle.translation.y));
          }
        }
      }
      function drawTriangleFromTriangleParent(canvas, tree, boardParams, vertices) {
        const triangleVertices = [];
        const d0_1 = Math.hypot(vertices[0].x - vertices[1].x, vertices[0].y - vertices[1].y);
        const d1_2 = Math.hypot(vertices[1].x - vertices[2].x, vertices[1].y - vertices[2].y);
        const d2_0 = Math.hypot(vertices[2].x - vertices[0].x, vertices[2].y - vertices[0].y);
        if (d0_1 > d1_2 && d0_1 > d2_0) {
          triangleVertices.push(new Two.Vector((vertices[0].x + vertices[1].x) / 2, (vertices[0].y + vertices[1].y) / 2))
          triangleVertices.push(vertices[2]);
          if (tree.triangleCutSide === 0) {
            triangleVertices.push(vertices[0]);
          } else {
            triangleVertices.push(vertices[1]);
          }
        } else if (d1_2 > d0_1 && d1_2 > d2_0) {
          triangleVertices.push(new Two.Vector((vertices[1].x + vertices[2].x) / 2, (vertices[1].y + vertices[2].y) / 2))
          triangleVertices.push(vertices[0]);
          if (tree.triangleCutSide === 0) {
            triangleVertices.push(vertices[1]);
          } else {
            triangleVertices.push(vertices[2]);
          }
        } else {
          triangleVertices.push(new Two.Vector((vertices[2].x + vertices[0].x) / 2, (vertices[2].y + vertices[0].y) / 2))
          triangleVertices.push(vertices[1]);
          if (tree.triangleCutSide === 0) {
            triangleVertices.push(vertices[2]);
          } else {
            triangleVertices.push(vertices[0]);
          }
        }
        const triangle = canvas.makePath(triangleVertices, true);
        triangle.fill = tree.getColor() || 'rgba(0, 150, 255, 0.5)';
        if (!boardParams.grid) triangle.stroke = null;

        // Position children if any
        if (tree.children && tree.children.length > 0) {
          for (const child of tree.children) {
            drawTriangleFromTriangleParent(canvas, child, boardParams, vertices);
          }
        }
      }
      function getAbsoluteVertices(vertices, parentX, parentY) {
        return vertices.map(vertex => new Two.Vector(vertex.x + parentX, vertex.y + parentY));
      }
      // Draw the tree

      const rootItem = new Item(0, true);
      rootItem.children = this.items;
      drawFlexTree(this.canvas, rootItem, this.boardParams, 600, 100);
      this.updatePreview();
      this.canvas.update();
    },
    updatePreview() {
      this.preview.clear();

      // Get the objects in the first canvas
      const objects = this.canvas.scene.children;

      for (let i = 0; i < 6; i++) { // TODO: Get rows from properties
        const rowGroup = new Two.Group();
        // Clone each object and apply transformation
        objects.forEach((object) => {
          const clone = object.clone();
          rowGroup.add(clone);
        });
        let translationX = 0;
        let translationY = i * this.canvas.height;
        let scaleX = 1;
        let scaleY = 1;
        // Flip horizontally
        if (this.boardParams.fliph && i % this.boardParams.fliphEvery) {
          scaleX = -1;
          translationX += this.preview.width; // Adjust position
        }
        // Flip vertically
        if (this.boardParams.flipv && i % this.boardParams.flipvEvery) {
          scaleY = -1;
          translationY = this.preview.height - (i - 1) * this.canvas.height;
        }
        rowGroup.translation.x = translationX;
        rowGroup.translation.y = translationY;
        rowGroup.scale = new Two.Vector(scaleX, scaleY);
        this.preview.add(rowGroup); // Add the cloned object to the preview canvas
      }

      this.preview.update();
    },
    getItemById(id) {
      const getItemByIdRecursively = (items) => {
        for (let item of items) {
          if (item.id === id) {
            return item;
          }
          if (item.children && item.children.length > 0) {
            const found = getItemByIdRecursively(item.children);
            if (found) {
              return found;
            }
          }
        }
        return null;
      };
      return getItemByIdRecursively(this.items);
    },
    addItem() {
      if (this.selectedItem) {
        this.selectedItem.addChild(true);
      } else {
        this.items.push(new Item(this.items.length + 1, true));
      }
      this.render();
    },
    onWoodChange(value) {
      this.selectedItem.changeWood(value);
      this.render();
    },
    onIdChange(value) {
      this.selectedItem.changeId(value);
      this.selectedItemIds = [value];
    },
    removeItem() {
      const removeItemRecursively = (items) => {
        for (let i = 0; i < items.length; i++) {
          if (items[i].id === this.selectedItemIds[0]) {
            this.selectedItemIds = [];
            items.splice(i, 1);
            return true;
          }
          if (items[i].children && items[i].children.length > 0) {
            if (removeItemRecursively(items[i].children)) {
              return true;
            }
          }
        }
        return false;
      };
      removeItemRecursively(this.items);
      this.render();
    },
    splitSelectedElementTopRightBottomLeft() {
      this.selectedItem.split(true);
      this.render();
    },
    splitSelectedElementTopLeftBottomRight() {
      this.selectedItem.split(false);
      this.render();
    },
    splitTriangle() {
      this.selectedItem.split(false);
      this.render();
    },
    print() {
      const canvasElement = this.$refs.previewCanvas;
      if (!canvasElement) {
        console.error("Canvas not found!");
        return;
      }
      html2canvas(canvasElement).then(async (canvas) => {
        const imgData = canvas.toDataURL("image/png");
        const pdf = await genPdfObject(imgData);
        pdf.save("document_with_markdown_and_image.pdf");
      });
    }
  }
};
</script>

<style>
html,
body {
  margin: 0;
  height: 100%;
}

#main {
  display: flex;
  height: 100%;
  width: 100%;
}

.canvas-container {
  background-color: aliceblue;
  height: 100%;
  width: 70%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.canvas {
  background-color: white;
  width: 600px;
  height: 100px;
  margin-top: 5px;
  margin-bottom: 5px;
}

.action {
  margin-left: 5px;
  margin-right: 5px;
}

.mdi-box-cutter-icon {
  font-size: 20px;
  position: absolute;
  top: 10px;
  right: 10px;
  color: inherit;
}

.mdi-form-icon {
  font-size: 16px;
  color: inherit;
  position: absolute;
  bottom: 10px;
  left: 12px;
}

.sidebar {
  display: flex;
  flex-direction: column;
  width: 40%;
}

.preview {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.tree {
  height: auto;
  min-height: 30%;
  max-height: 60%;
  padding: 10px;
}

.params {
  height: 25%;
  padding: 4px;
}
</style>
