<template>
  <div id="app">
    <RouterView />
  </div>
</template>

<script>
import { RouterView } from 'vue-router';

export default {
  name: 'App',
  components: {
  },
  mounted() {
    this.$store.dispatch('loadMenuList')
  }
}
</script>

<style>
#app {
  /* 设置为body的高度 */
  height: 100%;
  /* background-color: aliceblue; */
}
</style>
