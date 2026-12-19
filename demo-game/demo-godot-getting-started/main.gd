# extends Control：本脚本继承 Godot 的 Control（UI 控件基类）。
# 解决什么：获得锚点/边距布局、鼠标与焦点输入、主题样式等 UI 能力，
# 从而把本节点当作界面根节点使用，无需从零实现这些机制。
extends Control


# _ready()：节点首次进入场景树并完成初始化后，引擎自动调用的生命周期回调。
# 解决什么：在「子节点都已就绪、可以安全访问」的时机做一次性初始化
#（取子节点、连信号、读配置等），避免在构造时节点尚未进树导致访问失败。
# @onready：等节点进入场景树、子节点就绪后再取值，相当于在 _ready() 里再执行 get_node。
# 解决什么：成员变量初始化发生在节点进树之前，这时 $Button 还不存在；推迟到就绪后再取，避免空引用。
@onready var button: Button = $Button

# 饼图数据与画法封装在 PieChart 里；真正画到屏幕上发生在本脚本的 _draw()。
var pie_chart := PieChart.new()


func _ready() -> void:
	# 自定义类基本用法演示（见 my_class.gd）
	var player := MyClass.new("小明", 10)  # 构造：传入初始名字与分数
	player.add_score(5)                    # 调用实例方法
	print(player.describe())               # 小明 当前得分：15

	var guest := MyClass.make_guest()      # 静态工厂：不先持有实例也能创建
	print(guest.describe())                # 访客 当前得分：0

	pie_chart.title = "水果占比"

	# pressed：按钮被点击时发出的信号。connect 把信号接到下面的回调函数。
	# 解决什么：点击发生时引擎通知脚本，无需在 _process() 里每帧轮询鼠标。
	button.pressed.connect(_on_button_pressed)


# 按钮点击回调：每次按下「点击打印日志」都会执行。
func _on_button_pressed() -> void:
	print("按钮被点击")



# _process() 写会随时间变化的逻辑：每帧执行一次。
# 适合：用 delta 做移动、计时、冷却；读持续输入；更新分数、血量、倒计时；
# 状态变了、需要重画时调用 queue_redraw()。
# 一次性工作放在 _ready()；按钮点击打印放在 _on_button_pressed()。
# 分工：_process() 算出这一帧的结果，_draw() 把这个结果画出来。
var elapsed := 0.0

func _process(delta: float) -> void:
	elapsed += delta  # 用 delta 累加运行时间，帧率变化时快慢保持一致
	queue_redraw()    # 状态已更新，通知引擎按新结果重绘


# _draw() 写根据当前状态把画面画出来的代码。
# 适合：draw_rect()、draw_circle()、draw_line()、draw_string()；
# 根据变量决定颜色、位置、大小。
# 按钮、标签这类现成控件优先用节点自己显示；自己画线、画形状、画文字时再用 _draw()。
func _draw() -> void:
	draw_string(
		ThemeDB.fallback_font,
		Vector2(24, 100),
		"已运行：%.1f 秒" % elapsed
	)
	# 把当前 Control 当作画布交给饼图类，在本节点的 _draw() 里直接画出。
	pie_chart.draw(self, Vector2(24, 120), Vector2(500, 360))
