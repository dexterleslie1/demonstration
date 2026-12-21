<template>
    <div style="display: flex;flex-direction: row;height:100%;">
        <!-- 侧边栏 -->
        <div style="width:200px;">
            <!-- logo区域 -->
            <div style="text-align: center;">
                Hello
            </div>
            <el-scrollbar style="height:100%;">
                <el-menu>
                    <el-menu-item index="1">
                        <i class="el-icon-menu"></i>
                        <span slot="title">选项1</span>
                    </el-menu-item>
                    <el-menu-item index="2">
                        <i class="el-icon-menu"></i>
                        <span slot="title">选项1</span>
                    </el-menu-item>
                    <el-menu-item index="3">
                        <i class="el-icon-menu"></i>
                        <span slot="title">选项1</span>
                    </el-menu-item>
                    <el-menu-item index="4">
                        <i class="el-icon-menu"></i>
                        <span slot="title">选项1</span>
                    </el-menu-item>
                    <el-menu-item index="5">
                        <i class="el-icon-menu"></i>
                        <span slot="title">选项1</span>
                    </el-menu-item>
                </el-menu>
            </el-scrollbar>
        </div>
        <div>
            <!-- 顶部导航栏 -->
            <div>
                <el-menu mode="horizontal" @select="handleSelectNavTop">
                    <el-menu-item v-for="menu in $store.getters['getNavTopMenuList']()" :key="menu.id" :index="menu.id">
                        <i :class="menu.icon"></i>
                        <span slot="title">{{ menu.name }}</span>
                    </el-menu-item>
                </el-menu>
            </div>
            <!-- Tabs区域 -->
            <div>

            </div>
            <RouterView />
        </div>
    </div>
</template>

<script>
import { RouterView } from 'vue-router';
import { mapGetters } from 'vuex';

export default {
    computed: {
        ...mapGetters
    },
    methods: {
        handleSelectNavTop(path, keyPath) {
            console.log(path, keyPath)
        }
    }
}
</script>

<style scoped></style>