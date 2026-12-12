# extends Control：本脚本继承 Godot 的 Control（UI 控件基类）。
# 解决什么：获得锚点/边距布局、鼠标与焦点输入、主题样式等 UI 能力，
# 从而把本节点当作界面根节点使用，无需从零实现这些机制。
extends Control


# _ready()：节点首次进入场景树并完成初始化后，引擎自动调用的生命周期回调。
# 解决什么：在「子节点都已就绪、可以安全访问」的时机做一次性初始化
#（取子节点、连信号、读配置等），避免在构造时节点尚未进树导致访问失败。
func _ready() -> void:
	# 自定义类基本用法演示（见 my_class.gd）
	var player := MyClass.new("小明", 10)  # 构造：传入初始名字与分数
	player.add_score(5)                    # 调用实例方法
	print(player.describe())               # 小明 当前得分：15

	var guest := MyClass.make_guest()      # 静态工厂：不先持有实例也能创建
	print(guest.describe())                # 访客 当前得分：0



# _process(delta)：每帧由引擎自动调用；delta 为距上一帧的秒数。
# 解决什么：在稳定帧循环里做持续更新（动画、计时、跟随鼠标等），
# 并用 delta 换算速度，避免帧率波动导致快慢不一。
func _process(delta: float) -> void:
	pass
