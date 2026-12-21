import Vue from 'vue'
import Vuex from 'vuex'

Vue.use(Vuex)

export default new Vuex.Store({
    state: {
        menuList: null
    },
    getters: {
        // 获取顶部导航菜单列表
        getNavTopMenuList(state) {
            return function () {
                // 菜单列表为空时直接返回null
                if (!state.menuList || state.menuList.length == 0) {
                    return null
                }

                var menuListToReturn = []
                for (var menu of state.menuList) {
                    var parentId = menu.parentId
                    if (parentId == 0) {
                        menuListToReturn.push(menu)
                    }
                }

                return menuListToReturn
            }
        },
        // 获取侧边栏的菜单列表
        getSidebarMenuList(state) {
            return function() {
                
            }
        }
    },
    mutations: {
        SET_MENULIST(state, menuList) {
            state.menuList = menuList
        },
    },
    actions: {
        // 从后端加载菜单列表
        loadMenuList(context) {
            return new Promise(function (resolve, reject) {
                setTimeout(function () {
                    context.commit('SET_MENULIST', [{
                        id: 1,
                        parentId: 0,
                        name: '菜单1',
                        icon: 'el-icon-menu',
                    },{
                        id: 2,
                        parentId: 0,
                        name: '菜单2',
                        icon: 'el-icon-menu',
                    },{
                        id: 3,
                        parentId: 0,
                        name: '菜单3',
                        icon: 'el-icon-menu',
                    },])
                    resolve()
                }, 1000)
            })
        }
    }
})
