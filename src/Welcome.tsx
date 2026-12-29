import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Platform, ScrollView, View, useWindowDimensions } from 'react-native'
import { ArrowRight, ArrowUpRight, Check, Clock3, MapPin, Sparkles, Ticket } from 'lucide-react-native'
import { Btn, Brand, Label, Photo, Reveal, T, between, gold, green, ink, muted, paper, row, styles } from './ui'
import { demo } from './api'

export type Entry = (screen: string) => void

function FloatingTicket({ visible }: { visible: boolean }) {
  const [lift] = useState(() => new Animated.Value(0))
  useEffect(() => {
    let active = true
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(lift, { toValue: 1, duration: 2300, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(lift, { toValue: 0, duration: 2300, useNativeDriver: Platform.OS !== 'web' }),
    ]))
    const configure = (reduced: boolean) => { if (!active) return; if (reduced || !visible) { animation.stop(); lift.setValue(0) } else animation.start() }
    void AccessibilityInfo.isReduceMotionEnabled().then(configure)
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', configure)
    return () => { active = false; animation.stop(); subscription.remove() }
  }, [lift, visible])
  return <Animated.View style={{ backgroundColor: paper, borderRadius: 21, padding: 18, width: 170, gap: 9, transform: [{ rotate: '-7deg' }, { translateY: lift.interpolate({inputRange:[0,1],outputRange:[0,-9]}) }] }}>
    <View style={between}><Label>Pickup ticket</Label><Ticket size={19} color={green}/></View>
    <T h size={43}>032</T><View style={{height:1, backgroundColor:'#DCE2D8'}}/>
    <View style={row}><Clock3 size={15} color={green}/><T size={13} b c={green}>10:00 AM</T></View>
    <T size={12} c={muted}>Annapurna · sample</T>
  </Animated.View>
}
const features = [
  ['01', 'Find your moment', 'See how many orders are booked for each pickup slot and choose a quieter time.'],
  ['02', 'Know when it’s ready', 'The open app alerts you when the kitchen marks your order ready.'],
  ['03', 'Give food a voice', 'Tell the canteen what sold out and rate the food after collection.'],
  ['04', 'Run a clearer counter', 'Staff see paid orders, demand, feedback and average preparation time.'],
]
export function Welcome({ go }: { go: Entry }) {
  const { width } = useWindowDimensions()
  const [heroVisible, setHeroVisible] = useState(true)
  const wide = width >= 850
  const tiny = width < 390
  const start = () => go(demo ? 'demo' : 'register')
  return <ScrollView style={{flex:1, backgroundColor:paper}} scrollEventThrottle={100} onScroll={(event) => setHeroVisible(event.nativeEvent.contentOffset.y < (wide ? 700 : 1200))}>
    <View style={{backgroundColor:green, overflow:'hidden'}}>
      <View style={[styles.wrap, {maxWidth:1280, paddingHorizontal:wide?48:20, paddingTop:20, paddingBottom:wide?76:52}]}>
        <View style={{...between, gap:10}}><Brand light/><View style={row}><Btn title="Sign in" kind="gold" onPress={() => go('login')} /></View></View>
        <View style={{flexDirection:wide?'row':'column', alignItems:wide?'center':'stretch', gap:wide?40:34, paddingTop:wide?95:64}}>
          <View style={{flex:1, gap:23}}>
            <View style={{...row, alignSelf:'flex-start', backgroundColor:'#1C6C57', paddingVertical:8, paddingHorizontal:12, borderRadius:30}}><Sparkles size={15} color={gold}/><T size={12} b c={paper}>MADE FOR VIIT BREAKS</T></View>
            <T h c={paper} size={wide?78:tiny?48:54} style={{maxWidth:650}}>Your break is for <T h c={gold} size={wide?78:tiny?48:54}>living.</T></T>
            <T c="#D9EAE0" size={wide?20:17} style={{maxWidth:520}}>Order ahead from your campus canteens. Pick your time, collect your food and get more of your break back.</T>
            <View style={{...row, flexWrap:'wrap', gap:12}}><Btn kind="gold" onPress={start} style={{minHeight:55, paddingHorizontal:23}}><T b c={ink}>{demo ? 'Try the demo' : 'Get started'}</T><ArrowRight size={19} color={ink}/></Btn><Btn kind="plain" onPress={() => go('login')}><T b c={paper}>Already have an account?</T><ArrowUpRight size={17} color={paper}/></Btn></View>
            <T c="#C1D8CB" size={13}>Annapurna Canteen  ·  Food Bite  ·  VIIT</T>
          </View>
          <View style={{width:wide?430:'100%', height:wide?430:340, borderRadius:wide?210:40, backgroundColor:'#F4C35B', alignItems:'center', justifyContent:'center'}}>
            <View style={{position:'absolute', width:300, height:300, borderRadius:160, borderWidth:1, borderColor:'#FFFFFF80'}} />
            <View style={{position:'absolute', width:230, height:230, borderRadius:130, borderWidth:1, borderColor:'#FFFFFF80'}} />
            <View style={{transform:[{rotate:'8deg'}]}}><Photo id={0} size={wide?255:200} r={wide?128:100}/></View>
            <View style={{position:'absolute', left:wide?8:10, bottom:wide?32:17}}><FloatingTicket visible={heroVisible}/></View>
            <View style={{position:'absolute', right:wide?15:10, top:wide?55:25, backgroundColor:paper, borderRadius:30, paddingVertical:10, paddingHorizontal:14, ...row}}><Check color={green} size={16}/><T b size={13}>Order placed</T></View>
          </View>
        </View>
      </View>
    </View>
    <Reveal style={{...styles.wrap,maxWidth:1280,paddingHorizontal:wide?48:20,paddingVertical:wide?90:60,gap:36}}>
      <View style={{flexDirection:wide?'row':'column',gap:wide?65:20}}><View style={{flex:1,gap:14}}><Label c={green}>A better kind of break</Label><T h size={wide?52:36}>Less waiting.<br/>More campus life.</T></View><T size={18} c={muted} style={{flex:1,maxWidth:500}}>From the first craving to the last bite, RushLess connects students and canteen staff in one simple flow.</T></View>
      <View style={{flexDirection:wide?'row':'column',gap:14}}>{[
        ['01','Choose your food','Browse today’s menu and find your pickup time.'],
        ['02','Show your token','Pay at the counter using cash or UPI.'],
        ['03','Collect and go','Follow your order and pick it up when called.'],
      ].map(([n,title,detail])=><View key={n} style={{flex:1,backgroundColor:'#E9EFE4',borderRadius:24,padding:25,gap:18,minHeight:200}}><T h size={15} c={green}>{n} / 03</T><T h size={25}>{title}</T><T c={muted}>{detail}</T></View>)}</View>
    </Reveal>
    <View style={{backgroundColor:'#F2C861'}}><View style={[styles.wrap,{maxWidth:1280,paddingHorizontal:wide?48:20,paddingVertical:wide?85:60,gap:30}]}><Label c={ink}>Two canteens. One app.</Label><T h size={wide?48:35} style={{maxWidth:600}}>Your favourites, right on campus.</T><View style={{flexDirection:wide?'row':'column',gap:16}}>{[[0,'Annapurna Canteen','Tiffins & meals'],[12,'Food Bite','Rice, biryani & snacks']].map(([id,name,detail])=><View key={String(name)} style={{flex:1,backgroundColor:paper,borderRadius:25,padding:17,...row,gap:16}}><Photo id={Number(id)} size={80} r={18}/><View style={{flex:1,gap:5}}><T h size={20}>{name}</T><T c={muted}>{detail}</T><View style={row}><MapPin size={13} color={green}/><T size={12} c={green}>VIIT campus</T></View></View></View>)}</View></View></View>
    <Reveal style={{...styles.wrap,maxWidth:1280,paddingHorizontal:wide?48:20,paddingVertical:wide?90:60,gap:35}}><View style={{gap:12}}><Label c={green}>Built around the real rush</Label><T h size={wide?48:35}>A little more clarity for everyone.</T></View><View style={{flexDirection:wide?'row':'column',flexWrap:'wrap',gap:15}}>{features.map(([n,title,detail])=><View key={n} style={{width:wide?'48%':'100%',borderWidth:1,borderColor:'#DCE2D8',borderRadius:24,padding:24,gap:14}}><Label c={green}>{n} / THE DETAILS</Label><T h size={24}>{title}</T><T c={muted}>{detail}</T></View>)}</View><T c={muted} size={13}>The rush meter shows order counts, not a wait-time prediction. Illustrative food images.</T></Reveal>
    <View style={{backgroundColor:ink}}><View style={[styles.wrap,{maxWidth:1280,paddingHorizontal:wide?48:20,paddingVertical:wide?74:55,gap:24}]}><Label c={gold}>Ready when you are</Label><T h c={paper} size={wide?48:36}>Make room for your break.</T><T c="#C1D8CB" size={17}>Your next campus meal starts here.</T><View style={{alignSelf:'flex-start'}}><Btn kind="gold" title={demo ? 'Try the demo' : 'Get started'} onPress={start}/></View><View style={{height:1,backgroundColor:'#3B554B',marginTop:30}}/><View style={{...between,flexWrap:'wrap'}}><Brand light/><T c="#C1D8CB" size={13}>RushLess · Built for VIIT</T></View></View></View>
  </ScrollView>
}
