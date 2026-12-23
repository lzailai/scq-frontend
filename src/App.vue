<script>
export default {
  onLaunch: function () {
    console.log('App Launch')
  },
  onShow: function () {
    console.log('App Show')
  },
  onHide: function () {
    console.log('App Hide')
  },
}
</script>

<style>
/*每个页面公共css */
/* #ifdef H5 */
/* 关闭 uni-app H5 导航栏默认阴影：框架会在 body:after 延迟 3 秒预加载 cdn.dcloud.net.cn 的阴影图，本项目不使用该阴影 */
body:after { animation: none !important; content: none !important; }
.uni-page-head-shadow { animation: none !important; }
.uni-page-head-shadow:after { background-image: none !important; }
/* #endif */
</style>
