# class_name：把本脚本注册为全局类型名，任意脚本里可直接写 PieChart.new()。
# 解决什么：不必每次用 preload/load 路径引用，类型提示与自动补全也更方便。
class_name PieChart

## RefCounted：带引用计数的基类，用于管理「不在场景树里」的对象生命周期。
## 解决什么：饼图只是数据和画法，不必做成场景节点；由 main.gd 的 _draw() 传入画布来绘制。
extends RefCounted


# 一片扇形的数据：标签、数值、颜色。
# 解决什么：把「画什么」和「怎么画」分开，改数据即可改图，不必改绘制代码。
class Slice:
	var label: String = ""
	var value: float = 0.0
	var color: Color = Color.WHITE

	func _init(p_label: String = "", p_value: float = 0.0, p_color: Color = Color.WHITE) -> void:
		label = p_label
		value = p_value
		color = p_color


# 饼图数据。数值越大，对应扇形占的角度越大。
var slices: Array[Slice] = []

# 标题画在饼图上方。
var title: String = "饼图"


func _init() -> void:
	set_demo_slices()


# 写入演示数据。
func set_demo_slices() -> void:
	slices = [
		Slice.new("苹果", 35.0, Color(0.91, 0.30, 0.24)),
		Slice.new("香蕉", 25.0, Color(0.95, 0.77, 0.06)),
		Slice.new("橙子", 20.0, Color(0.90, 0.49, 0.13)),
		Slice.new("葡萄", 20.0, Color(0.61, 0.35, 0.71)),
	]


# 替换全部扇形数据。
func set_slices(new_slices: Array[Slice]) -> void:
	slices = new_slices


# 数值总和，用来把每一片换算成角度（占比）。
func _total_value() -> float:
	var total := 0.0
	for slice in slices:
		total += maxf(slice.value, 0.0)
	return total


# 把饼图画到调用方的画布上。canvas 通常传入 main.gd 的 self（Control 也是 CanvasItem）。
# 解决什么：绘制发生在 main.gd 的 _draw() 里，饼图类只负责「怎么画」，不自己占一个场景节点。
func draw(canvas: CanvasItem, origin: Vector2, chart_size: Vector2) -> void:
	var font: Font = ThemeDB.fallback_font
	var total := _total_value()

	canvas.draw_string(font, origin + Vector2(8, 22), title, HORIZONTAL_ALIGNMENT_LEFT, -1, 18)

	if total <= 0.0 or slices.is_empty():
		canvas.draw_string(font, origin + Vector2(8, 52), "暂无数据", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(0.7, 0.7, 0.7))
		return

	# 饼图放在区域左侧，半径随传入尺寸自适应。
	var legend_width := 140.0
	var pie_area := Vector2(chart_size.x - legend_width, chart_size.y - 32.0)
	var radius := minf(pie_area.x, pie_area.y) * 0.42
	var center := origin + Vector2(pie_area.x * 0.5, 32.0 + pie_area.y * 0.5)

	# 从正上方开始，按顺时针方向扫过一整圈（Godot 的 Y 轴向下，角度增大即为顺时针）。
	var start_angle := -PI * 0.5

	for slice in slices:
		var sweep := TAU * maxf(slice.value, 0.0) / total
		_draw_slice(canvas, center, radius, start_angle, start_angle + sweep, slice.color)
		start_angle += sweep

	# 外圈描边，让饼图轮廓更清楚。
	canvas.draw_arc(center, radius, 0.0, TAU, 64, Color(1, 1, 1, 0.35), 2.0, true)

	_draw_legend(canvas, font, origin + Vector2(chart_size.x - legend_width + 8.0, 48.0), total)


# 画一片扇形：圆心 + 圆弧上的若干点组成多边形，再用纯色填充。
# 解决什么：Godot 没有现成的 draw_pie()，用多边形逼近圆弧即可画出扇形。
func _draw_slice(canvas: CanvasItem, center: Vector2, radius: float, from_angle: float, to_angle: float, color: Color) -> void:
	if to_angle <= from_angle or radius <= 0.0:
		return

	# 扇形越大，圆弧分段越多，边缘越圆滑。
	var steps := maxi(8, int(ceil((to_angle - from_angle) / TAU * 64.0)))
	var points := PackedVector2Array()
	points.append(center)

	for i in range(steps + 1):
		var angle := from_angle + (to_angle - from_angle) * float(i) / float(steps)
		points.append(center + Vector2(cos(angle), sin(angle)) * radius)

	canvas.draw_colored_polygon(points, color)


# 图例：色块 + 名称 + 百分比，方便对照每一片扇形。
func _draw_legend(canvas: CanvasItem, font: Font, origin: Vector2, total: float) -> void:
	var line_height := 28.0
	for i in range(slices.size()):
		var slice: Slice = slices[i]
		var y := origin.y + float(i) * line_height
		var swatch := Rect2(origin.x, y, 16.0, 16.0)
		canvas.draw_rect(swatch, slice.color)
		var percent := maxf(slice.value, 0.0) / total * 100.0
		var text := "%s  %.0f%%" % [slice.label, percent]
		canvas.draw_string(font, Vector2(origin.x + 24.0, y + 14.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 14)
