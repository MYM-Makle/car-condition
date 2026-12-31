import { createRouter, createWebHashHistory } from 'vue-router'
import Login from './Login.vue'
import VehicleStage from './VehicleStage.vue'
import FindCar from './FindCar.vue'
import Services from './Services.vue'
import Climate from './Climate.vue'
import ControlHistory from './ControlHistory.vue'
import Scan from './Scan.vue'
import MyVehicle from './MyVehicle.vue'
import ConditionPanel from './ConditionPanel.vue'
import VehicleList from './VehicleList.vue'
import RecordsPage from './RecordsPage.vue'

if (/^#(home|find|service|mine|login)$/.test(location.hash)) history.replaceState(null,'','#/'+location.hash.slice(1))

const records = {
  inspection:'车检信息', diagnosis:'车检与诊断', catalog:'检测项目', check:'检测详情', pressure:'胎压健康',
  trip:'行程详情', day:'用车报告', month:'用车报告', trend:'用车报告', maintenance:'下次保养', history:'维保与违章', violations:'违章查询',
  detail:'车辆详情', permissions:'车辆权限', balance:'车机流量', messages:'流量 · OTA · 消息',
  media:'历史照片', shares:'车辆分享', keyShares:'已分享钥匙', shareHistory:'车辆分享',
}

export const router = createRouter({
  history:createWebHashHistory(),
  routes:[
    {path:'/login',name:'login',component:Login,meta:{public:true}},
    {path:'/login/pass',name:'pass',component:Login,meta:{public:true}},
    {path:'/register',name:'register',component:Login,meta:{public:true,title:'注册长安账号'}},
    {path:'/login/reset',name:'reset',component:Login,meta:{public:true,title:'设置或找回密码'}},
    {path:'/home',name:'home',component:VehicleStage,meta:{tab:true}},
    {path:'/find',name:'find',component:FindCar,meta:{tab:true}},
    {path:'/service',name:'service',component:Services,meta:{tab:true}},
    {path:'/scan',name:'scan',component:Scan,meta:{simulation:true,title:'3D 整车故障扫描'}},
    {path:'/climate',name:'climate',component:Climate,meta:{title:'空调与备车计划'}},
    {path:'/control-history',name:'controlHistory',component:ControlHistory,meta:{title:'操作历史'}},
    {path:'/mine',name:'mine',component:MyVehicle,meta:{tab:true}},
    {path:'/vehicles',name:'vehicles',component:VehicleList,meta:{title:'我的车辆'}},
    {path:'/vehicles/link',name:'linkVehicle',component:VehicleList,meta:{title:'绑定或接收车辆'}},
    {path:'/account/security',name:'security',component:VehicleList,meta:{title:'修改或找回密码'}},
    {path:'/status',name:'status',component:ConditionPanel,meta:{title:'车辆状态'}},
    ...Object.entries(records).map(([name,title])=>({path:`/records/${name}`,name,component:RecordsPage,meta:{title,record:true}})),
    {path:'/:other(.*)*',redirect:'/home'},
  ],
  scrollBehavior(_to,_from,saved) { return saved ?? { top:0 } },
})

export function goBack() {
  const route = router.currentRoute.value
  if (route.meta.tab || route.name === 'pass') return router.replace(route.name === 'pass' ? '/login' : '/home')
  if (history.state?.back) return router.back()
  if (route.name === 'linkVehicle') return router.replace('/vehicles')
  if (route.name === 'security') return router.replace('/mine')
  return router.replace(route.meta.public ? '/login' : '/home')
}
