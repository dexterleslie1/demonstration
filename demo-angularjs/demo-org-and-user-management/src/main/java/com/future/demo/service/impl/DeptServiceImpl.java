package com.future.demo.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.future.demo.entity.Dept;
import com.future.demo.mapper.DeptMapper;
import com.future.demo.service.DeptService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class DeptServiceImpl implements DeptService {

    @Resource
    DeptMapper deptMapper;

    @Override
    public List<Dept> list() {
        QueryWrapper<Dept> queryWrapper = Wrappers.query();
        queryWrapper.orderByAsc("order_num");
        return deptMapper.selectList(queryWrapper);
    }

    @Override
    public List<Dept> getDeptTree() {
        List<Dept> allDepts = list();
        // 构建父级部门列表
        List<Dept> parentDepts = allDepts.stream()
                .filter(dept -> dept.getParentId() == null || dept.getParentId() == 0)
                .collect(Collectors.toList());
        
        // 递归构建子部门
        for (Dept parent : parentDepts) {
            buildChildren(parent, allDepts);
        }
        
        return parentDepts;
    }
    
    private void buildChildren(Dept parent, List<Dept> allDepts) {
        List<Dept> children = allDepts.stream()
                .filter(dept -> parent.getId().equals(dept.getParentId()))
                .collect(Collectors.toList());
        
        if (!children.isEmpty()) {
            parent.setChildren(children);
            for (Dept child : children) {
                buildChildren(child, allDepts);
            }
        }
    }

    @Override
    public boolean addDept(Dept dept) {
        dept.setCreateTime(LocalDateTime.now());
        return deptMapper.insert(dept) > 0;
    }

    @Override
    public boolean deleteDept(Long id) {
        // 先检查是否有子部门
        QueryWrapper<Dept> queryWrapper = Wrappers.query();
        queryWrapper.eq("parent_id", id);
        List<Dept> children = deptMapper.selectList(queryWrapper);
        
        if (!children.isEmpty()) {
            return false; // 存在子部门，不能删除
        }
        
        return deptMapper.deleteById(id) > 0;
    }

    @Override
    public List<Dept> searchDeptByName(String name) {
        QueryWrapper<Dept> queryWrapper = Wrappers.query();
        queryWrapper.like("name", name).orderByAsc("order_num");
        return deptMapper.selectList(queryWrapper);
    }
}
