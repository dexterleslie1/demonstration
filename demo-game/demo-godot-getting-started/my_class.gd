# class_name：把本脚本注册为全局类型名，任意脚本里可直接写 MyClass.new()。
# 解决什么：不必每次用 preload/load 路径引用，类型提示与自动补全也更方便。
class_name MyClass

## RefCounted：带引用计数的基类，用于管理「不在场景树里」的对象生命周期。
##
## 解决的问题：
## 普通 Object 不会自动回收，创建后必须自己 free()，忘了就会泄漏。
## RefCounted 用引用计数：每多一个引用 +1，没人引用时自动销毁。
##
## 示例：
##   var a = MyData.new()  # 引用计数 = 1
##   var b = a             # 引用计数 = 2
##   a = null              # 引用计数 = 1
##   b = null              # 引用计数 = 0 → 自动释放
##
## 和 Node 的区别：
## - Node：场景树里的节点，随节点树 queue_free() 释放（如 Player、UI、Camera）
## - RefCounted：纯数据 / 工具类，引用归零自动释放（如棋盘状态、配置、算法结果）
##
## 注意：若本脚本要挂在场景节点上，应改成 extends Node（或 Node2D、Control 等）。
extends RefCounted

# 成员变量：属于「这一份对象」自己的数据，new() 出多个实例互不影响。
var name: String = ""
var score: int = 0


# _init：用 .new(...) 创建实例时自动调用，相当于构造函数。
# 解决什么：创建时就把必要数据填好，避免先 new 再到处手动赋值。
func _init(p_name: String = "玩家", p_score: int = 0) -> void:
	name = p_name
	score = p_score


# 普通方法：封装对自身数据的操作，调用方不必直接改内部字段逻辑。
func add_score(points: int) -> void:
	score += points


# 带返回值的方法：把计算结果交给调用方使用。
func describe() -> String:
	return "%s 当前得分：%d" % [name, score]


# 静态方法：挂在类型上，不依赖某个具体实例。调用：MyClass.make_guest()
# 解决什么：提供工厂/工具入口，调用前不必先持有一个 MyClass 对象。
static func make_guest() -> MyClass:
	return MyClass.new("访客", 0)
