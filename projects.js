// The item indices match the exhibits in each room, independent of menu order.
window.cabinProjects = [
  {title:'机械臂比赛', en:'Huazhong CNC Cup', page:'workshops/gripper/index.html'},
  {title:'睿抗机器人比赛', en:'RAICOM Robotics Competition', page:'workshops/raicom/index.html'},
  {title:'智能垃圾桶', en:'SmartBin', page:'workshops/sorting/index.html'}
];

window.portfolioDirectory = function(){
  const {text:t}=window.PortfolioLocale;
  const gripper={room:1,item:0,title:t('华中数控杯 · 机械臂夹爪','Huazhong CNC Cup · Robotic gripper')};
  const raicom={room:1,item:1,title:t('睿抗机器人比赛','RAICOM Robotics Competition')};
  const sorting={
    room:1,item:2,title:t('云联智拣 · 智能垃圾分类','SmartBin · Automated waste sorting'),
    image:'workshops/sorting/assets/workshop-girl.webp',
    caption:t('国家级大创项目负责人，负责电控与模块通信','National student innovation project lead · Electronics and communication')
  };
  const star={room:2,item:0,title:t('STAR · 医学图像分割','STAR · Medical image segmentation')};
  const aem={
    room:2,item:1,title:t('AEM · 机器人操作记忆','AEM · Memory for robot manipulation'),
    image:'research/aem/assets/experiment-bench.webp',
    caption:t('IEEE RA-L 共同第一作者，署名第一','IEEE RA-L · Co-first author, listed first')
  };
  const mantis={
    room:3,item:2,title:t('Mantis 双臂质检','Mantis dual-arm inspection'),
    image:'career/mantis/assets/o6-cover.webp',
    caption:t('双臂交接、六面检测与自动对焦','Dual-arm handoff, six-sided inspection and autofocus')
  };
  const xingxin={room:3,item:1,title:t('行信医疗实习','Xingxin Medical internship')};
  const guojiang={room:3,item:0,title:t('国匠实习','Guojiang internship')};
  return {
    featured:[mantis,aem,sorting],
    groups:[[gripper,raicom,sorting],[star,aem],[guojiang,xingxin,mantis]]
  };
};
