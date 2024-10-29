import {createRouter,createWebHistory} from 'vue-router'

//导入组件
import LoginVue from '../views/LoginHu.vue'
import LayoutVue from '@/views/LayoutHu.vue'

//与子路由有关的导入
import AnimeUnwatchedVue from '@/views/anime/AnimeUnwatched.vue'
import AnimeWatchedVue from '@/views/anime/AnimeWatched.vue'
import UserAvatarVue from '@/views/user/UserAvatar.vue'
import UserInfoVue from '@/views/user/UserInfo.vue'
import UserResetPasswordVue from '@/views/user/UserResetPassword.vue'
//定义路由关系
const routes = [
    {path:'/login',component:LoginVue},
    {path:'/',component:LayoutVue,redirect: '/anime/unwatched',children:[
        {path:'/anime/unwatched',component:AnimeUnwatchedVue},
        {path:'/anime/watched',component:AnimeWatchedVue},
        {path:'/user/info',component:UserInfoVue},
        {path:'/user/avatar',component:UserAvatarVue},
        {path:'/user/resetPassword',component:UserResetPasswordVue}
    ]}
]

//创建路由器
const router = createRouter({
    history:createWebHistory(),
    routes:routes
})

//导出路由
export default router