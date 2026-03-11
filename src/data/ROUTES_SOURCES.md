# 航线数据来源说明

## Modern Container Era（现代集装箱时代）

现代集装箱航线选取依据：

- **Trans-Pacific（跨太平洋）**：上海、深圳、釜山 ↔ 洛杉矶 — 对应 UNCTAD / Statista 等统计中的 Asia–North America 主航线（经太平洋，不经大陆）。
- **Asia–Europe（亚欧）**：新加坡、宁波舟山、香港 ↔ 鹿特丹 — 对应 Asia–Europe 主航线，途经印度洋与苏伊士水道；`waypoints` 为阿拉伯海 (12°N, 55°E)、苏伊士/塞得港 (31.26°N, 32.31°E)，保证图示沿水道、不横跨大陆。
- **Middle East–Asia**：迪拜杰贝阿里 ↔ 新加坡 — 印度洋常规集装箱航线。
- **Transatlantic（跨大西洋）**：纽约新泽西 ↔ 鹿特丹 — 对应 North America–Europe 主航线（经大西洋）。

绘制时经度按短弧处理，亚欧航线使用上述 waypoints，避免航线在图上穿越大陆。

**参考**：UNCTAD Review of Maritime Transport；Statista container trade routes；行业主流东西向航线（太平洋、苏伊士、大西洋）。
